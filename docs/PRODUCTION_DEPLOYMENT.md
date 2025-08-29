# Production Deployment Guide

This guide covers deploying the Simple API Endpoint Manager to production environments, with specific focus on Windows Server deployment.

## Table of Contents

1. [Deployment Options](#deployment-options)
2. [Windows Server Deployment](#windows-server-deployment)
3. [Vercel Deployment](#vercel-deployment)
4. [Docker Deployment](#docker-deployment)
5. [Environment Configuration](#environment-configuration)
6. [Security Considerations](#security-considerations)
7. [Performance Optimization](#performance-optimization)
8. [Monitoring & Maintenance](#monitoring--maintenance)
9. [Backup & Recovery](#backup--recovery)

## Deployment Options

| Platform | Best For | Pros | Cons |
|----------|----------|------|------|
| Windows Server | Enterprise/On-premise | Full control, Data sovereignty | Requires maintenance |
| Vercel | SaaS/Cloud | Zero config, Auto-scaling | Less control |
| Docker | Containerized | Portable, Consistent | Container overhead |

## Windows Server Deployment

### Prerequisites

- Windows Server 2019 or later (2022 recommended)
- 4GB RAM minimum (8GB recommended)
- 20GB free disk space
- IIS with URL Rewrite module
- Node.js 20.x LTS
- Git
- SSL Certificate

### Step-by-Step Installation

#### 1. Install Required Software

```powershell
# Run as Administrator

# Install Chocolatey (package manager)
Set-ExecutionPolicy Bypass -Scope Process -Force
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# Install Node.js
choco install nodejs-lts -y

# Install Git
choco install git -y

# Install IIS and features
Enable-WindowsFeature -Name Web-Server, Web-Common-Http, Web-Static-Content, Web-Default-Doc, Web-Dir-Browsing, Web-Http-Errors, Web-Http-Redirect, Web-App-Dev, Web-Net-Ext45, Web-Asp-Net45, Web-ISAPI-Ext, Web-ISAPI-Filter, Web-Includes, Web-WebSockets

# Install URL Rewrite Module
choco install urlrewrite -y

# Install PM2 (Process Manager)
npm install -g pm2
npm install -g pm2-windows-startup
```

#### 2. Setup Application Directory

```powershell
# Create application directory
New-Item -ItemType Directory -Path "C:\inetpub\api-manager" -Force
cd C:\inetpub\api-manager

# Clone repository
git clone <repository-url> .

# Navigate to app directory
cd app

# Install dependencies
npm install --production

# Build application
npm run build
```

#### 3. Configure Environment Variables

Create `C:\inetpub\api-manager\app\.env.production`:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_production_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_production_service_role_key

# Application Configuration
NEXT_PUBLIC_APP_URL=https://your-domain.com
NODE_ENV=production
PORT=3000

# Security
JWT_SECRET=generate_strong_secret_key_here
API_KEY=generate_api_key_for_internal_use

# Playwright Configuration
PLAYWRIGHT_BROWSERS_PATH=C:\playwright-browsers
PLAYWRIGHT_TIMEOUT=30000
PLAYWRIGHT_HEADLESS=true

# Performance
MAX_CONCURRENT_EXECUTIONS=10
CACHE_TTL=3600

# Logging
LOG_LEVEL=info
LOG_FILE=C:\logs\api-manager\app.log
```

#### 4. Setup Database

```powershell
# Run production migrations
npm run db:migrate:prod

# Verify database connection
npm run db:verify
```

#### 5. Configure PM2 Process Manager

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'api-manager',
    script: 'npm',
    args: 'start',
    cwd: 'C:\\inetpub\\api-manager\\app',
    instances: 2,
    exec_mode: 'cluster',
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: 'C:\\logs\\api-manager\\error.log',
    out_file: 'C:\\logs\\api-manager\\out.log',
    log_file: 'C:\\logs\\api-manager\\combined.log',
    time: true
  }]
};
```

Start with PM2:

```powershell
# Start application
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup Windows startup
pm2-startup install
```

#### 6. Configure IIS as Reverse Proxy

Create `web.config` in `C:\inetpub\api-manager`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="ReverseProxyInboundRule" stopProcessing="true">
          <match url="(.*)" />
          <action type="Rewrite" url="http://localhost:3000/{R:1}" />
        </rule>
      </rules>
    </rewrite>
    <httpProtocol>
      <customHeaders>
        <add name="X-Frame-Options" value="SAMEORIGIN" />
        <add name="X-Content-Type-Options" value="nosniff" />
        <add name="X-XSS-Protection" value="1; mode=block" />
      </customHeaders>
    </httpProtocol>
    <security>
      <requestFiltering>
        <requestLimits maxAllowedContentLength="104857600" />
      </requestFiltering>
    </security>
  </system.webServer>
</configuration>
```

#### 7. Configure SSL Certificate

Using IIS Manager:

1. Open IIS Manager
2. Select your server
3. Double-click "Server Certificates"
4. Click "Import" or "Create Certificate Request"
5. Bind certificate to your site on port 443

#### 8. Setup Windows Firewall

```powershell
# Allow HTTPS traffic
New-NetFirewallRule -DisplayName "API Manager HTTPS" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow

# Allow HTTP traffic (optional, for redirect)
New-NetFirewallRule -DisplayName "API Manager HTTP" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow
```

#### 9. Install Playwright Browsers

```powershell
# Set browsers path
$env:PLAYWRIGHT_BROWSERS_PATH="C:\playwright-browsers"

# Install browsers
cd C:\inetpub\api-manager\app
npx playwright install chromium
```

### Windows Service Alternative (Without IIS)

Create Windows Service using `node-windows`:

```powershell
npm install -g node-windows

# Create service script
```

Create `install-service.js`:

```javascript
const Service = require('node-windows').Service;

const svc = new Service({
  name: 'API Endpoint Manager',
  description: 'Simple API Endpoint Manager Service',
  script: 'C:\\inetpub\\api-manager\\app\\node_modules\\next\\dist\\bin\\next',
  scriptOptions: 'start',
  nodeOptions: [
    '--harmony',
    '--max_old_space_size=4096'
  ],
  env: [{
    name: 'NODE_ENV',
    value: 'production'
  }, {
    name: 'PORT',
    value: '3000'
  }]
});

svc.on('install', () => {
  svc.start();
  console.log('Service installed and started');
});

svc.install();
```

Run: `node install-service.js`

## Vercel Deployment

### 1. Prepare Repository

```bash
# Ensure vercel.json exists
```

Create `vercel.json`:

```json
{
  "buildCommand": "cd app && npm run build",
  "outputDirectory": "app/.next",
  "installCommand": "cd app && npm install",
  "framework": "nextjs",
  "env": {
    "PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD": "1"
  }
}
```

### 2. Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### 3. Configure Environment Variables

In Vercel Dashboard:
1. Go to Project Settings
2. Navigate to Environment Variables
3. Add all production environment variables
4. Redeploy

## Docker Deployment

### 1. Create Dockerfile

```dockerfile
# Dockerfile
FROM node:20-alpine AS base

# Install dependencies for Playwright
RUN apk add --no-cache \
    chromium \
    nss \
    freetype \
    freetype-dev \
    harfbuzz \
    ca-certificates \
    ttf-freefont

# Set Playwright environment
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=true
ENV PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium-browser

WORKDIR /app

# Copy package files
COPY app/package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application files
COPY app/ .

# Build application
RUN npm run build

# Expose port
EXPOSE 3000

# Start application
CMD ["npm", "start"]
```

### 2. Create docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_SUPABASE_URL=${SUPABASE_URL}
      - NEXT_PUBLIC_SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
      - SUPABASE_SERVICE_ROLE_KEY=${SUPABASE_SERVICE_ROLE_KEY}
    volumes:
      - ./logs:/app/logs
    restart: unless-stopped
    
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app
    restart: unless-stopped
```

### 3. Deploy with Docker

```bash
# Build and run
docker-compose up -d --build

# View logs
docker-compose logs -f
```

## Environment Configuration

### Production Environment Variables

```env
# Required Variables
NEXT_PUBLIC_SUPABASE_URL=        # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=   # Supabase anonymous key
SUPABASE_SERVICE_ROLE_KEY=       # Supabase service role key
NEXT_PUBLIC_APP_URL=              # Production URL

# Security
JWT_SECRET=                       # 32+ character secret
API_KEY=                          # API authentication key
ALLOWED_ORIGINS=                  # CORS origins (comma-separated)
SESSION_SECRET=                   # Session encryption key

# Performance
MAX_CONCURRENT_EXECUTIONS=10      # Max parallel script executions
CACHE_TTL=3600                    # Cache time-to-live in seconds
REQUEST_TIMEOUT=120000            # Request timeout in ms

# Playwright
PLAYWRIGHT_BROWSERS_PATH=         # Browser installation path
PLAYWRIGHT_TIMEOUT=30000          # Script execution timeout
PLAYWRIGHT_HEADLESS=true          # Always true for production

# Monitoring
SENTRY_DSN=                       # Sentry error tracking
LOG_LEVEL=info                    # Log level (error/warn/info/debug)
METRICS_ENABLED=true              # Enable metrics collection
```

## Security Considerations

### 1. Application Security

```javascript
// app/src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Add security headers
  const response = NextResponse.next();
  
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Content-Security-Policy', 
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';"
  );
  
  return response;
}
```

### 2. API Rate Limiting

```javascript
// app/src/lib/rate-limit.ts
import { RateLimiter } from 'limiter';

const limiters = new Map();

export function getRateLimiter(key: string, tokensPerInterval: number = 60) {
  if (!limiters.has(key)) {
    limiters.set(key, new RateLimiter({
      tokensPerInterval,
      interval: 'minute',
      fireImmediately: true
    }));
  }
  return limiters.get(key);
}
```

### 3. Script Sandboxing

```javascript
// Ensure scripts run in isolated context
const sandbox = {
  page,
  params: sanitizeParams(params),
  body: sanitizeBody(body),
  console: {
    log: (...args) => logs.push(args.join(' '))
  }
};
```

### 4. Authentication Setup

```javascript
// app/src/lib/auth.ts
import jwt from 'jsonwebtoken';

export async function verifyApiKey(request: Request) {
  const apiKey = request.headers.get('X-API-Key');
  
  if (!apiKey || apiKey !== process.env.API_KEY) {
    throw new Error('Invalid API key');
  }
}
```

## Performance Optimization

### 1. Enable Caching

```javascript
// next.config.js
module.exports = {
  experimental: {
    incrementalCacheHandlerPath: './cache-handler.js',
  },
  images: {
    minimumCacheTTL: 60,
  },
};
```

### 2. Database Connection Pooling

```javascript
// app/src/lib/supabase/server.ts
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    db: {
      schema: 'public'
    },
    auth: {
      persistSession: false
    },
    global: {
      headers: {
        'x-connection-pooling': 'true'
      }
    }
  }
);
```

### 3. Browser Pool Management

```javascript
// app/src/lib/playwright/pool.ts
class BrowserPool {
  private browsers: Browser[] = [];
  private maxBrowsers = 5;
  
  async getBrowser() {
    if (this.browsers.length < this.maxBrowsers) {
      const browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      this.browsers.push(browser);
      return browser;
    }
    
    // Return least used browser
    return this.browsers[0];
  }
}
```

## Monitoring & Maintenance

### 1. Health Check Endpoint

```javascript
// app/src/app/api/health/route.ts
export async function GET() {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.env.npm_package_version
  };
  
  return Response.json(health);
}
```

### 2. Logging Configuration

```javascript
// app/src/lib/logger.ts
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ 
      filename: 'error.log', 
      level: 'error' 
    }),
    new winston.transports.File({ 
      filename: 'combined.log' 
    })
  ]
});
```

### 3. Monitoring Setup

Windows Performance Monitor:
```powershell
# Create custom performance counters
logman create counter APIManager -cf counters.txt -si 60 -f csv -o C:\logs\performance.csv

# counters.txt content:
\Processor(_Total)\% Processor Time
\Memory\Available MBytes
\Process(node)\% Processor Time
\Process(node)\Private Bytes
```

### 4. Automated Backups

```powershell
# Create backup script
$backupScript = @'
$date = Get-Date -Format "yyyy-MM-dd"
$source = "C:\inetpub\api-manager"
$destination = "D:\backups\api-manager-$date.zip"

Compress-Archive -Path $source -DestinationPath $destination

# Cleanup old backups (keep 30 days)
Get-ChildItem "D:\backups" -Filter "api-manager-*.zip" | 
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | 
    Remove-Item
'@

# Schedule daily backup
$action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-File C:\scripts\backup.ps1"
$trigger = New-ScheduledTaskTrigger -Daily -At 2am
Register-ScheduledTask -TaskName "API Manager Backup" -Action $action -Trigger $trigger
```

## Backup & Recovery

### Database Backup

```bash
# Supabase automatic backups
# Configure in Supabase Dashboard > Settings > Backups

# Manual backup via API
curl -X POST https://api.supabase.com/v1/projects/{project-id}/backups \
  -H "Authorization: Bearer {api-key}"
```

### Application Backup

```powershell
# Full application backup
Backup-WebConfiguration -Name "APIManagerBackup"
Copy-Item -Path "C:\inetpub\api-manager" -Destination "D:\backups\api-manager" -Recurse
```

### Disaster Recovery Plan

1. **RPO (Recovery Point Objective)**: 24 hours
2. **RTO (Recovery Time Objective)**: 4 hours

Recovery Steps:
```powershell
# 1. Restore application files
Expand-Archive -Path "D:\backups\api-manager-latest.zip" -DestinationPath "C:\inetpub\api-manager"

# 2. Restore IIS configuration
Restore-WebConfiguration -Name "APIManagerBackup"

# 3. Restore database (from Supabase backup)

# 4. Restart services
iisreset
pm2 restart all
```

## Troubleshooting Production Issues

### Common Issues

#### High Memory Usage
```powershell
# Check memory usage
pm2 monit

# Restart with memory limit
pm2 restart api-manager --max-memory-restart 1G
```

#### Playwright Browser Issues
```bash
# Reinstall browsers
$env:PLAYWRIGHT_BROWSERS_PATH="C:\playwright-browsers"
npx playwright install chromium --force
```

#### Database Connection Issues
```javascript
// Add connection retry logic
const MAX_RETRIES = 3;
let retries = 0;

while (retries < MAX_RETRIES) {
  try {
    await supabase.from('endpoints').select('*').limit(1);
    break;
  } catch (error) {
    retries++;
    await new Promise(resolve => setTimeout(resolve, 1000 * retries));
  }
}
```

### Performance Tuning

```powershell
# Increase Node.js memory
$env:NODE_OPTIONS="--max-old-space-size=4096"

# Enable production optimizations
$env:NODE_ENV="production"
```

## Support Contacts

- **Technical Issues**: Create issue in GitHub repository
- **Security Issues**: Email security@your-domain.com
- **Emergency Support**: On-call rotation schedule