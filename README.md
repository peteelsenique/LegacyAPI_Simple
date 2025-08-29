# Simple API Endpoint Manager

A lightweight Windows-based application that allows users to create API endpoints backed by Playwright automation scripts. Users can define endpoints, write Playwright scripts to handle requests, and the system executes these scripts headlessly when the endpoints are called.

## 📚 Documentation

- **[Developer Guide](./docs/DEVELOPER.md)** - Installation, setup, architecture, and contribution guidelines
- **[User Guide](./docs/USER_GUIDE.md)** - How to use the application, create endpoints, and write scripts
- **[API Reference](./docs/API_REFERENCE.md)** - Complete API documentation for all endpoints
- **[Local Network Deployment](./docs/LOCAL_NETWORK_DEPLOYMENT.md)** - Simple setup for internal network use (no SSL required)
- **[Production Deployment](./docs/PRODUCTION_DEPLOYMENT.md)** - Full production setup with SSL, security, and monitoring

## 🚀 Quick Start

### Prerequisites

- Node.js 20+ and npm 10+
- Windows 10/11 or Windows Server 2019+
- Supabase account (for database)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd LegacyAPI_Simple

# Install dependencies
cd app
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your Supabase credentials

# Run database migrations
npm run db:migrate

# Start development server
npm run dev
```

The application will be available at `http://localhost:3000`

## 🎯 Features

- **Visual Endpoint Builder** - Create and manage API endpoints through an intuitive web interface
- **Playwright Script Editor** - Write browser automation scripts with Monaco Editor (VS Code editor)
- **Template Library** - Pre-built templates for common automation tasks
- **Real-time Execution** - Execute scripts headlessly and get instant results
- **File Downloads** - Support for both JSON responses and file downloads
- **Execution Logs** - Track all endpoint executions with detailed logs
- **Security** - Sandboxed script execution with configurable timeouts

## 📖 What Can You Build?

- **Web Scrapers** - Extract data from any website
- **Form Automation** - Fill and submit web forms automatically
- **PDF Generators** - Create PDFs from web pages
- **Data Exporters** - Export data in various formats (Excel, CSV, JSON)
- **Testing Endpoints** - Automated testing for web applications
- **Integration APIs** - Bridge between systems that don't have APIs

## 🛠️ Technology Stack

- **Frontend**: Next.js 15.5, React 19, TypeScript, Tailwind CSS v4
- **Backend**: Next.js API Routes, Playwright
- **Database**: Supabase (PostgreSQL)
- **Editor**: Monaco Editor
- **UI Components**: Shadcn UI, Radix UI

## 📄 License

[Your License Here]

## 🤝 Contributing

See [Developer Guide](./docs/DEVELOPER.md#contributing) for contribution guidelines.

## 🐛 Support

For issues and questions, please [create an issue](https://github.com/your-repo/issues).