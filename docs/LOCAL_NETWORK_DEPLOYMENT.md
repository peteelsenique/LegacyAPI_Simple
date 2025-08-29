# Local Network Deployment Guide

This guide covers deploying the Simple API Endpoint Manager for **internal/local network use only**, without SSL certificates or complex authentication. Perfect for corporate intranets, local development teams, or isolated network environments.

## Table of Contents

1. [Overview](#overview)
2. [Quick Setup (Windows)](#quick-setup-windows)
3. [Quick Setup (Linux)](#quick-setup-linux)
4. [Direct Node.js Deployment](#direct-nodejs-deployment)
5. [Security Considerations for Local Networks](#security-considerations-for-local-networks)
6. [Network Configuration](#network-configuration)
7. [Troubleshooting](#troubleshooting)

## Overview

### When to Use This Guide

- ✅ Application will only be accessed within your local network
- ✅ Users access via IP address (e.g., `http://192.168.1.100:3000`)
- ✅ No external/internet access required
- ✅ Trust all users on the network (no authentication needed)
- ✅ Simplified setup without SSL/HTTPS

### What You'll Get

- Application accessible at `http://<server-ip>:3000`
- No SSL certificate configuration
- No authentication requirements (optional)
- Simple single-command startup
- Easy maintenance

## Quick Setup (Windows)

### Prerequisites

- Windows 10/11 or Windows Server
- Node.js 20+ installed
- Git installed
- Network access to Supabase (for database)

### Installation Steps

```powershell
# 1. Open PowerShell as Administrator

# 2. Create application directory
New-Item -ItemType Directory -Path "C:\api-manager" -Force
cd C:\api-manager

# 3. Clone the repository
git clone <repository-url> .
cd app

# 4. Install dependencies
npm install

# 5. Create environment file
Copy-Item .env.example .env.local
```

### Configure Environment (.env.local)

```env
# Supabase Configuration (required)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=production
PORT=3000

# Disable Authentication for Local Network
DISABLE_AUTH=true
ALLOW_ALL_ORIGINS=true

# Playwright Configuration
PLAYWRIGHT_BROWSERS_PATH=./browsers
PLAYWRIGHT_TIMEOUT=30000
PLAYWRIGHT_HEADLESS=true
```

### Install Playwright Browsers

```powershell
# Install Chromium for automation
npx playwright install chromium
```

### Run Database Migrations

```powershell
# Setup database tables
npm run db:migrate
```

### Start the Application

```powershell
# Option 1: Direct start (simple)
npm run build
npm start

# Application is now running at http://localhost:3000
# Other computers can access via http://<your-ip>:3000
```

### Get Your Server IP Address

```powershell
# Find your IP address
ipconfig | findstr /i "IPv4"

# Look for something like:
# IPv4 Address. . . . . . . . . . . : 192.168.1.100
```

Users can now access: `http://192.168.1.100:3000`

### Setup as Windows Service (Optional)

For automatic startup, create `start-api-manager.bat`:

```batch
@echo off
cd /d C:\api-manager\app
npm start
```

Add to Windows Startup:
1. Press `Win + R`, type `shell:startup`
2. Copy `start-api-manager.bat` to this folder

Or use Task Scheduler:
```powershell
$action = New-ScheduledTaskAction -Execute "C:\api-manager\start-api-manager.bat"
$trigger = New-ScheduledTaskTrigger -AtStartup
Register-ScheduledTask -TaskName "API Manager" -Action $action -Trigger $trigger -RunLevel Highest
```

## Quick Setup (Linux)

### Installation on Ubuntu/Debian

```bash
# 1. Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 2. Install Git
sudo apt-get install -y git

# 3. Clone repository
cd /opt
sudo git clone <repository-url> api-manager
cd api-manager/app

# 4. Install dependencies
sudo npm install

# 5. Configure environment
sudo cp .env.example .env.local
sudo nano .env.local  # Edit with your settings

# 6. Install Playwright browsers
sudo npx playwright install-deps
sudo npx playwright install chromium

# 7. Build application
sudo npm run build

# 8. Run migrations
sudo npm run db:migrate
```

### Start with PM2 (Recommended)

```bash
# Install PM2
sudo npm install -g pm2

# Start application
sudo pm2 start npm --name "api-manager" -- start

# Save PM2 config
sudo pm2 save

# Setup auto-start on boot
sudo pm2 startup systemd -u $USER --hp /home/$USER
```

### Access the Application

```bash
# Get server IP
ip addr show | grep inet

# Access from any computer on network:
# http://192.168.1.101:3000
```

## Direct Node.js Deployment

### Simplest Possible Setup

If you just want to run the application directly without any process managers:

#### Windows (Command Prompt)

```batch
:: Navigate to app folder
cd C:\api-manager\app

:: Set environment to production
set NODE_ENV=production

:: Build once
npm run build

:: Start server
npm start
```

#### Linux/Mac (Terminal)

```bash
# Navigate to app folder
cd /path/to/api-manager/app

# Set environment to production
export NODE_ENV=production

# Build once
npm run build

# Start server
npm start
```

### Keep Running After Closing Terminal

#### Windows - Using `nohup` equivalent

```powershell
# Use Start-Process to run in background
Start-Process -WindowStyle Hidden -FilePath "npm" -ArgumentList "start" -WorkingDirectory "C:\api-manager\app"
```

#### Linux - Using `nohup`

```bash
# Run in background
nohup npm start > app.log 2>&1 &

# Or using screen
screen -dmS api-manager npm start
```

## Security Considerations for Local Networks

### Minimal Security (Trusted Network)

If you trust all users on your network, you can disable authentication:

```javascript
// app/src/middleware.ts
export function middleware(request: NextRequest) {
  // Skip auth for local network
  if (process.env.DISABLE_AUTH === 'true') {
    return NextResponse.next();
  }
  
  // ... normal auth logic
}
```

### Basic IP Whitelisting (Optional)

Restrict access to specific IP ranges:

```javascript
// app/src/lib/security.ts
const ALLOWED_IPS = [
  '192.168.1.0/24',  // Allow 192.168.1.x
  '10.0.0.0/8',      // Allow 10.x.x.x
  '172.16.0.0/12'    // Allow 172.16-31.x.x
];

export function isAllowedIP(ip: string): boolean {
  // Implementation of IP range checking
  return ALLOWED_IPS.some(range => isInRange(ip, range));
}
```

### Simple Shared Secret (Optional)

If you want minimal security without complex auth:

```env
# .env.local
SHARED_SECRET=your-team-secret-key
```

```javascript
// app/src/app/api/execute/[...path]/route.ts
export async function POST(request: Request) {
  // Simple shared secret check
  const secret = request.headers.get('X-Secret');
  
  if (process.env.SHARED_SECRET && secret !== process.env.SHARED_SECRET) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  // ... continue with execution
}
```

Usage from client:
```javascript
fetch('http://192.168.1.100:3000/api/execute/my-endpoint', {
  headers: {
    'X-Secret': 'your-team-secret-key'
  }
});
```

## Network Configuration

### Windows Firewall

Allow Node.js through firewall:

```powershell
# Allow Node.js
New-NetFirewallRule -DisplayName "Node.js API Manager" -Direction Inbound -Program "C:\Program Files\nodejs\node.exe" -Action Allow

# Or allow specific port
New-NetFirewallRule -DisplayName "API Manager Port 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
```

### Linux Firewall (ufw)

```bash
# Allow port 3000
sudo ufw allow 3000/tcp

# Allow from specific subnet only
sudo ufw allow from 192.168.1.0/24 to any port 3000
```

### Router Configuration (if needed)

If accessing from different subnets:
1. No port forwarding needed (local only)
2. Ensure subnets can communicate
3. Check corporate firewall rules

### Change Default Port

To use a different port (e.g., 8080):

```env
# .env.local
PORT=8080
```

Then access via: `http://192.168.1.100:8080`

## Troubleshooting

### Cannot Access from Other Computers

1. **Check Windows Firewall**
```powershell
# Temporarily disable to test (re-enable after!)
netsh advfirewall set allprofiles state off

# If this fixes it, add proper firewall rule
netsh advfirewall set allprofiles state on
New-NetFirewallRule -DisplayName "API Manager" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
```

2. **Check if server is listening**
```powershell
# Windows
netstat -an | findstr :3000

# Linux
netstat -tlnp | grep :3000
```

3. **Verify IP address**
```powershell
# Windows
ipconfig

# Linux
ip addr show
```

### Application Won't Start

1. **Port already in use**
```powershell
# Find what's using port 3000
netstat -ano | findstr :3000

# Kill the process (replace PID with actual number)
taskkill /PID <PID> /F
```

2. **Missing dependencies**
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

3. **Database connection issues**
```bash
# Test Supabase connection
npm run db:verify
```

### Playwright Browser Issues

```bash
# Reinstall browsers
npx playwright install chromium

# On Linux, install system dependencies
sudo npx playwright install-deps chromium
```

### Performance Issues

1. **Increase Node.js memory**
```powershell
# Windows
set NODE_OPTIONS=--max-old-space-size=4096

# Linux
export NODE_OPTIONS="--max-old-space-size=4096"
```

2. **Check system resources**
```powershell
# Windows - Task Manager or:
Get-Process node | Select-Object CPU, WS

# Linux
top -p $(pgrep node)
```

## Quick Commands Reference

### Start/Stop Application

```powershell
# Windows - Start
cd C:\api-manager\app
npm start

# Windows - Stop
# Press Ctrl+C in the terminal

# Linux with PM2 - Start
pm2 start api-manager

# Linux with PM2 - Stop
pm2 stop api-manager

# Linux with PM2 - Restart
pm2 restart api-manager

# Linux with PM2 - View logs
pm2 logs api-manager
```

### Check Application Status

```bash
# Check if running
curl http://localhost:3000/api/health

# From another computer
curl http://192.168.1.100:3000/api/health
```

### Update Application

```bash
# Stop application first
pm2 stop api-manager  # or Ctrl+C

# Pull latest changes
git pull

# Install new dependencies
npm install

# Rebuild
npm run build

# Run migrations if needed
npm run db:migrate

# Start again
pm2 start api-manager  # or npm start
```

## Minimal Production Checklist

For local network deployment, here's the minimum you need:

- [x] Node.js 20+ installed
- [x] Application files copied to server
- [x] Dependencies installed (`npm install`)
- [x] Environment variables configured (.env.local)
- [x] Database migrations run
- [x] Playwright browsers installed
- [x] Firewall allows port 3000
- [x] Application built (`npm run build`)
- [x] Application started (`npm start`)

That's it! Your application should be accessible at `http://<server-ip>:3000`

## Support

For issues specific to local network deployment:
1. Check firewall settings first
2. Verify network connectivity with `ping <server-ip>`
3. Check application logs in the console
4. Ensure Supabase is accessible from your network