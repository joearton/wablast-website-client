#!/bin/bash

echo "🚀 Starting WhatsAppLabs in Headless Mode..."

# Set environment variables for headless operation
export DISPLAY=:99
export CHROME_BIN=/usr/bin/google-chrome-stable

# Kill any existing processes
echo "Cleaning up existing processes..."
pkill -f "node server.js" 2>/dev/null || true
pkill -f "puppeteer" 2>/dev/null || true
pkill -f "chrome" 2>/dev/null || true

# Wait a moment
sleep 2

# Clean up WhatsApp session if needed
if [ "$1" = "--reset" ]; then
    echo "Resetting WhatsApp session..."
    rm -rf .wwebjs_auth 2>/dev/null || true
fi

# Start virtual display (for Linux servers)
if command -v Xvfb &> /dev/null; then
    echo "Starting virtual display..."
    Xvfb :99 -screen 0 1920x1080x24 &
    sleep 2
fi

# Start the application
echo "Starting WhatsAppLabs server..."
npm start
