// WhatsAppLabs Configuration
module.exports = {
    // WhatsApp Web Configuration
    whatsapp: {
        headless: false, // Run with Chrome window for debugging
        puppeteer: {
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu',
                '--no-first-run',
                '--disable-web-security',
                '--disable-features=VizDisplayCompositor',
                '--disable-background-timer-throttling',
                '--disable-backgrounding-occluded-windows',
                '--disable-renderer-backgrounding',
                '--user-data-dir=/tmp/chrome-user-data',
                '--window-size=1920,1080'
            ]
        }
    },
    
    // Server Configuration
    server: {
        port: process.env.PORT || 3000,
        host: '0.0.0.0'
    },
    
    // Message Configuration
    messaging: {
        defaultDelay: 3000, // 3 seconds between messages
        maxRetries: 3,
        timeout: 30000 // 30 seconds timeout per message
    },
    
    // File Upload Configuration
    upload: {
        maxFileSize: 10 * 1024 * 1024, // 10MB
        allowedTypes: ['text/csv', 'application/csv'],
        uploadDir: 'uploads/'
    }
};
