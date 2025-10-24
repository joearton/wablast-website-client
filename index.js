const { Client, LocalAuth } = require('whatsapp-web.js');
const csv = require('csv-parser');
const fs = require('fs');
const qrcode = require('qrcode-terminal');

class WhatsAppLabsBulkSender {
    constructor() {
        this.client = new Client({
            authStrategy: new LocalAuth(),
            puppeteer: {
                headless: true, // Run without opening Chrome window
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--no-first-run',
                    '--no-zygote',
                    '--single-process',
                    '--disable-gpu',
                    '--disable-background-timer-throttling',
                    '--disable-backgrounding-occluded-windows',
                    '--disable-renderer-backgrounding'
                ]
            }
        });
        
        this.isReady = false;
        this.setupEventHandlers();
    }

    setupEventHandlers() {
        this.client.on('qr', (qr) => {
            console.log('QR Code received, scan with your WhatsApp:');
            qrcode.generate(qr, { small: true });
        });

        this.client.on('ready', () => {
            console.log('WhatsApp client is ready!');
            this.isReady = true;
        });

        this.client.on('authenticated', () => {
            console.log('WhatsApp authenticated successfully!');
        });

        this.client.on('auth_failure', (msg) => {
            console.error('Authentication failed:', msg);
        });

        this.client.on('disconnected', (reason) => {
            console.log('WhatsApp client disconnected:', reason);
            this.isReady = false;
        });
    }

    async initialize() {
        try {
            await this.client.initialize();
            console.log('Initializing WhatsApp client...');
        } catch (error) {
            console.error('Failed to initialize WhatsApp client:', error);
            throw error;
        }
    }

    async waitForReady() {
        return new Promise((resolve) => {
            if (this.isReady) {
                resolve();
            } else {
                this.client.on('ready', resolve);
            }
        });
    }

    parseCSV(filePath) {
        return new Promise((resolve, reject) => {
            const results = [];
            fs.createReadStream(filePath)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', () => {
                    console.log(`Parsed ${results.length} contacts from CSV`);
                    resolve(results);
                })
                .on('error', reject);
        });
    }

    formatPhoneNumber(phone) {
        // Remove all non-digit characters
        let cleaned = phone.replace(/\D/g, '');
        
        // Add country code if not present (assuming Indonesia +62)
        if (cleaned.startsWith('0')) {
            cleaned = '62' + cleaned.substring(1);
        } else if (!cleaned.startsWith('62')) {
            cleaned = '62' + cleaned;
        }
        
        return cleaned + '@c.us';
    }

    async sendBulkMessages(csvPath, messageTemplate, delayMs = 2000) {
        try {
            if (!this.isReady) {
                throw new Error('WhatsApp client is not ready');
            }

            console.log('Reading CSV file...');
            const contacts = await this.parseCSV(csvPath);
            
            if (contacts.length === 0) {
                throw new Error('No contacts found in CSV file');
            }

            console.log(`Starting to send ${contacts.length} messages...`);
            
            let successCount = 0;
            let errorCount = 0;
            const errors = [];

            for (let i = 0; i < contacts.length; i++) {
                const contact = contacts[i];
                
                try {
                    // Format phone number
                    const phoneNumber = this.formatPhoneNumber(contact.phone || contact.number || contact.telepon);
                    
                    // Format message with contact data
                    let message = messageTemplate;
                    Object.keys(contact).forEach(key => {
                        const placeholder = `{${key}}`;
                        message = message.replace(new RegExp(placeholder, 'g'), contact[key]);
                    });

                    // Send message
                    await this.client.sendMessage(phoneNumber, message);
                    
                    console.log(`✓ Message sent to ${contact.name || phoneNumber} (${i + 1}/${contacts.length})`);
                    successCount++;
                    
                    // Add delay between messages to avoid being blocked
                    if (i < contacts.length - 1) {
                        console.log(`Waiting ${delayMs}ms before next message...`);
                        await new Promise(resolve => setTimeout(resolve, delayMs));
                    }
                    
                } catch (error) {
                    console.error(`✗ Failed to send to ${contact.name || contact.phone}: ${error.message}`);
                    errorCount++;
                    errors.push({
                        contact: contact,
                        error: error.message
                    });
                }
            }

            console.log('\n=== SENDING COMPLETE ===');
            console.log(`Total contacts: ${contacts.length}`);
            console.log(`Successful: ${successCount}`);
            console.log(`Failed: ${errorCount}`);
            
            if (errors.length > 0) {
                console.log('\nErrors:');
                errors.forEach(err => {
                    console.log(`- ${err.contact.name || err.contact.phone}: ${err.error}`);
                });
            }

            return {
                total: contacts.length,
                success: successCount,
                failed: errorCount,
                errors: errors
            };

        } catch (error) {
            console.error('Error in sendBulkMessages:', error);
            throw error;
        }
    }

    async disconnect() {
        if (this.client) {
            await this.client.destroy();
        }
    }
}

// Main execution
async function main() {
    const sender = new WhatsAppLabsBulkSender();
    
    try {
        // Initialize WhatsApp client
        await sender.initialize();
        await sender.waitForReady();
        
        // Configuration
        const csvPath = './contacts.csv';
        const messageTemplate = `Halo {name}, ini adalah pesan dari WhatsAppLabs!
        
Terima kasih telah bergabung dengan kami. Kami akan mengirimkan informasi terbaru kepada Anda.

Salam,
Tim WhatsAppLabs`;

        // Check if CSV file exists
        if (!fs.existsSync(csvPath)) {
            console.log('CSV file not found. Please create contacts.csv with the following format:');
            console.log('name,phone,email');
            console.log('John Doe,081234567890,john@example.com');
            console.log('Jane Smith,081234567891,jane@example.com');
            return;
        }

        console.log('Starting bulk message sending...');
        console.log('Press Ctrl+C to stop at any time');
        
        // Send bulk messages
        const result = await sender.sendBulkMessages(csvPath, messageTemplate, 3000);
        
        console.log('\nBulk messaging completed!');
        
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        await sender.disconnect();
        process.exit(0);
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    console.log('\nShutting down...');
    process.exit(0);
});

// Run the application
if (require.main === module) {
    main();
}

module.exports = WhatsAppLabsBulkSender;
