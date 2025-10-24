#!/bin/bash

echo "🔄 Restarting WhatsAppLabs Server..."

# Kill existing processes
echo "Stopping existing processes..."
pkill -f "node server.js" 2>/dev/null || true
pkill -f "puppeteer" 2>/dev/null || true
pkill -f "chrome" 2>/dev/null || true

# Wait a moment
sleep 2

# Clean up WhatsApp session
echo "Cleaning up WhatsApp session..."
rm -rf .wwebjs_auth 2>/dev/null || true

# Start server
echo "Starting server..."
npm start
