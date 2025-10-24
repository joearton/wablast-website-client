# WhatsAppLabs - WhatsApp Bulk Message Sender

A powerful web application for sending bulk WhatsApp messages using CSV data with template support and advanced filtering rules.

## Features

- 📱 **WhatsApp Web Integration** - Connect using QR code scanning
- 📊 **CSV Data Import** - Upload and preview CSV files with contact data
- 📝 **Message Templates** - Create and save reusable message templates with variables
- 🔍 **Advanced Filtering** - Apply rules to filter contacts before sending
- 📈 **Real-time Progress** - Live progress tracking with WebSocket updates
- 🎯 **Bulk Messaging** - Send messages to multiple contacts with configurable delays
- 📱 **Responsive Design** - Modern, mobile-friendly interface

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- WhatsApp account for scanning QR code

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd website-client
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the application**
   ```bash
   npm start
   ```

4. **For development with auto-restart**
   ```bash
   npm run dev
   ```

## Usage

### 1. Connect WhatsApp
- Open your browser and go to `http://localhost:3000`
- Scan the QR code with your WhatsApp mobile app
- Wait for the connection to be established

### 2. Upload CSV Data
- Go to the "Upload CSV" tab
- Upload a CSV file with contact information
- The CSV should contain columns like: `name`, `phone`, `email`, `company`, etc.

### 3. Create Message Templates
- Go to the "Templates" tab
- Create message templates using variables from your CSV
- Use `{variable_name}` syntax for dynamic content
- Example: `Hello {name}, your order {order_id} is ready!`

### 4. Set Up Filtering Rules (Optional)
- Go to the "Rules" tab
- Create rules to filter which contacts receive messages
- Available conditions: equals, contains, not empty, greater than

### 5. Send Messages
- Go to the "Send Messages" tab
- Select a template and configure delay between messages
- Click "Start Sending Messages" to begin the bulk sending process

## CSV Format

Your CSV file should have headers in the first row. Common column names:
- `name` or `nama` - Contact name
- `phone` or `telepon` - Phone number
- `email` - Email address
- `company` or `perusahaan` - Company name

Example CSV:
```csv
name,phone,email,company
John Doe,08123456789,john@example.com,ABC Corp
Jane Smith,08123456790,jane@example.com,XYZ Ltd
```

## Configuration

The application uses `config.js` for configuration:

- **WhatsApp Settings**: Puppeteer options for Chrome browser
- **Server Settings**: Port and host configuration
- **Message Settings**: Default delays and retry options
- **Upload Settings**: File size limits and allowed types

## API Endpoints

- `GET /` - Main application interface
- `POST /upload-csv` - Upload and parse CSV files
- `POST /save-template` - Save message templates
- `GET /templates` - Get saved templates
- `POST /send-messages` - Send bulk messages
- `GET /whatsapp-status` - Check WhatsApp connection status

## WebSocket Events

- `qr-code` - QR code data for WhatsApp connection
- `whatsapp-ready` - WhatsApp client is ready
- `whatsapp-disconnected` - WhatsApp connection lost
- `sending-started` - Bulk sending process started
- `message-sent` - Individual message sent successfully
- `message-failed` - Individual message failed
- `sending-completed` - Bulk sending process completed

## File Structure

```
website-client/
├── config.js              # Application configuration
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── public/
│   ├── index.html         # Main web interface
│   └── app.js            # Frontend JavaScript
├── uploads/              # Temporary file uploads
├── templates.json        # Saved message templates
└── README.md            # This file
```

## Troubleshooting

### WhatsApp Connection Issues
- Ensure your phone has internet connection
- Try refreshing the page and scanning QR code again
- Check if WhatsApp Web is not already connected on another device

### CSV Upload Issues
- Ensure CSV file is properly formatted with headers
- Check file size (max 10MB)
- Verify CSV contains required columns (name, phone)

### Message Sending Issues
- Verify WhatsApp is connected and ready
- Check phone number format (should include country code)
- Ensure message template variables match CSV columns

## Security Notes

- This application is for legitimate business use only
- Respect WhatsApp's terms of service
- Use appropriate delays between messages to avoid spam detection
- Keep your WhatsApp session secure

## License

MIT License - see LICENSE file for details

## Support

For issues and questions, please create an issue in the repository or contact the development team.

---

**⚠️ Important**: This tool is for legitimate business communication only. Always respect recipients' privacy and comply with local regulations regarding bulk messaging.
