const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');
const { Client, LocalAuth } = require('whatsapp-web.js');
const QRCode = require('qrcode');
const config = require('./config');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ 
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
            cb(null, true);
        } else {
            cb(new Error('Only CSV files are allowed!'), false);
        }
    }
});

// WhatsApp Client
let whatsappClient = null;
let isWhatsAppReady = false;
let qrCodeData = null;

// Initialize WhatsApp Client
function initializeWhatsApp() {
    console.log('Creating WhatsApp client...');
    whatsappClient = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: config.whatsapp.puppeteer
    });

    whatsappClient.on('qr', async (qr) => {
        console.log('QR Code received, generating data URL...');
        try {
            qrCodeData = await QRCode.toDataURL(qr);
            console.log('QR Code generated successfully, sending to client...');
            io.emit('qr-code', qrCodeData);
            console.log('QR Code sent to client');
        } catch (error) {
            console.error('Error generating QR code:', error);
        }
    });

    whatsappClient.on('ready', () => {
        console.log('WhatsApp client is ready!');
        isWhatsAppReady = true;
        io.emit('whatsapp-ready', { status: 'connected' });
        console.log('WhatsApp ready event sent to client');
    });

    whatsappClient.on('authenticated', () => {
        console.log('WhatsApp authenticated successfully!');
        io.emit('whatsapp-authenticated');
    });

    whatsappClient.on('auth_failure', (msg) => {
        console.error('Authentication failed:', msg);
        io.emit('whatsapp-error', { message: 'Authentication failed: ' + msg });
    });

    whatsappClient.on('disconnected', (reason) => {
        console.log('WhatsApp client disconnected:', reason);
        isWhatsAppReady = false;
        io.emit('whatsapp-disconnected', { reason: reason });
    });

    whatsappClient.on('loading_screen', (percent, message) => {
        console.log('WhatsApp loading:', percent + '%', message);
    });

    console.log('Initializing WhatsApp client...');
    whatsappClient.initialize().catch(error => {
        console.error('Failed to initialize WhatsApp client:', error);
    });
}

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Upload CSV file
app.post('/upload-csv', upload.single('csvFile'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No CSV file uploaded' });
        }

        const filePath = req.file.path;
        const results = [];
        
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', () => {
                // Clean up uploaded file
                fs.unlinkSync(filePath);
                
                res.json({
                    success: true,
                    data: results,
                    count: results.length,
                    columns: Object.keys(results[0] || {})
                });
            })
            .on('error', (error) => {
                fs.unlinkSync(filePath);
                res.status(500).json({ error: 'Error parsing CSV file: ' + error.message });
            });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Save template
app.post('/save-template', (req, res) => {
    try {
        const { name, content, variables } = req.body;
        
        if (!name || !content) {
            return res.status(400).json({ error: 'Template name and content are required' });
        }

        const template = {
            id: Date.now(),
            name,
            content,
            variables: variables || [],
            createdAt: new Date().toISOString()
        };

        // Save to file (in production, use database)
        const templatesFile = 'templates.json';
        let templates = [];
        
        if (fs.existsSync(templatesFile)) {
            templates = JSON.parse(fs.readFileSync(templatesFile, 'utf8'));
        }
        
        templates.push(template);
        fs.writeFileSync(templatesFile, JSON.stringify(templates, null, 2));
        
        res.json({ success: true, template });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get templates
app.get('/templates', (req, res) => {
    try {
        const templatesFile = 'templates.json';
        
        if (!fs.existsSync(templatesFile)) {
            return res.json([]);
        }
        
        const templates = JSON.parse(fs.readFileSync(templatesFile, 'utf8'));
        res.json(templates);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Send bulk messages
app.post('/send-messages', async (req, res) => {
    try {
        if (!isWhatsAppReady) {
            return res.status(400).json({ error: 'WhatsApp is not ready' });
        }

        const { contacts, template, rules, delay } = req.body;
        
        if (!contacts || !template) {
            return res.status(400).json({ error: 'Contacts and template are required' });
        }

        const results = {
            total: contacts.length,
            success: 0,
            failed: 0,
            errors: []
        };

        // Start sending process
        io.emit('sending-started', { total: contacts.length });

        for (let i = 0; i < contacts.length; i++) {
            const contact = contacts[i];
            
            try {
                // Apply rules if any
                if (rules && rules.length > 0) {
                    let shouldSend = true;
                    
                    for (const rule of rules) {
                        const fieldValue = contact[rule.field];
                        const condition = rule.condition;
                        const value = rule.value;
                        
                        switch (condition) {
                            case 'equals':
                                if (fieldValue !== value) shouldSend = false;
                                break;
                            case 'contains':
                                if (!fieldValue || !fieldValue.toString().includes(value)) shouldSend = false;
                                break;
                            case 'not_empty':
                                if (!fieldValue || fieldValue.toString().trim() === '') shouldSend = false;
                                break;
                            case 'greater_than':
                                if (parseFloat(fieldValue) <= parseFloat(value)) shouldSend = false;
                                break;
                        }
                    }
                    
                    if (!shouldSend) {
                        results.failed++;
                        results.errors.push({
                            contact: contact,
                            error: 'Filtered out by rules'
                        });
                        continue;
                    }
                }

                // Format phone number
                let phoneNumber = contact.phone || contact.number || contact.telepon;
                phoneNumber = phoneNumber.replace(/\D/g, '');
                
                if (phoneNumber.startsWith('0')) {
                    phoneNumber = '62' + phoneNumber.substring(1);
                } else if (!phoneNumber.startsWith('62')) {
                    phoneNumber = '62' + phoneNumber;
                }
                
                phoneNumber = phoneNumber + '@c.us';

                // Format message
                let message = template;
                Object.keys(contact).forEach(key => {
                    const placeholder = `{${key}}`;
                    message = message.replace(new RegExp(placeholder, 'g'), contact[key] || '');
                });

                // Send message
                await whatsappClient.sendMessage(phoneNumber, message);
                
                results.success++;
                io.emit('message-sent', { 
                    contact: contact, 
                    progress: i + 1, 
                    total: contacts.length 
                });
                
                // Delay between messages
                if (i < contacts.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, delay || 3000));
                }
                
            } catch (error) {
                results.failed++;
                results.errors.push({
                    contact: contact,
                    error: error.message
                });
                
                io.emit('message-failed', { 
                    contact: contact, 
                    error: error.message,
                    progress: i + 1,
                    total: contacts.length
                });
            }
        }

        io.emit('sending-completed', results);
        res.json(results);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get WhatsApp status
app.get('/whatsapp-status', (req, res) => {
    res.json({ 
        ready: isWhatsAppReady,
        qrCode: qrCodeData 
    });
});

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log('Client connected');
    
    socket.on('disconnect', () => {
        console.log('Client disconnected');
    });
});

// Initialize WhatsApp on server start
setTimeout(() => {
    console.log('Initializing WhatsApp client...');
    initializeWhatsApp();
}, 2000);

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

const PORT = config.server.port;
server.listen(PORT, config.server.host, () => {
    console.log(`WhatsAppLabs Web App running on http://localhost:${PORT}`);
    console.log('Running in headless mode - no Chrome window will open');
});
