# Developer Guide

This guide provides comprehensive information for developers working on the Simple API Endpoint Manager project.

## Table of Contents

1. [Development Environment Setup](#development-environment-setup)
2. [Project Structure](#project-structure)
3. [Architecture Overview](#architecture-overview)
4. [Database Setup](#database-setup)
5. [Development Workflow](#development-workflow)
6. [Testing](#testing)
7. [Deployment](#deployment)
8. [API Development](#api-development)
9. [Contributing](#contributing)
10. [Troubleshooting](#troubleshooting)

## Development Environment Setup

### Prerequisites

- **Node.js**: Version 20.0.0 or higher
- **npm**: Version 10.0.0 or higher
- **Git**: Latest version
- **VS Code** (recommended): With TypeScript and ESLint extensions
- **Windows**: Windows 10/11 or Windows Server 2019+
- **Supabase Account**: Free tier is sufficient for development

### Initial Setup

1. **Clone the Repository**
   ```bash
   git clone <repository-url>
   cd LegacyAPI_Simple
   ```

2. **Install Dependencies**
   ```bash
   cd app
   npm install
   ```

3. **Environment Configuration**
   ```bash
   # Copy the example environment file
   cp .env.example .env.local
   ```

   Edit `.env.local` with your configuration:
   ```env
   # Supabase Configuration
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   
   # Application Configuration
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   NODE_ENV=development
   
   # Playwright Configuration
   PLAYWRIGHT_BROWSERS_PATH=./browsers
   PLAYWRIGHT_TIMEOUT=30000
   ```

4. **Database Setup**
   ```bash
   # Run migrations
   npm run db:migrate
   
   # Seed initial data (optional)
   npm run db:seed
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```
   Application will be available at `http://localhost:3000`

## Project Structure

```
LegacyAPI_Simple/
├── app/                            # Next.js application
│   ├── src/
│   │   ├── app/                   # App router pages
│   │   │   ├── api/              # API routes
│   │   │   │   ├── endpoints/    # Endpoint CRUD operations
│   │   │   │   └── execute/      # Dynamic endpoint execution
│   │   │   ├── endpoints/        # UI pages for endpoint management
│   │   │   │   ├── page.tsx      # List endpoints
│   │   │   │   ├── new/          # Create endpoint
│   │   │   │   └── [id]/         # Edit endpoint
│   │   │   └── layout.tsx        # Root layout
│   │   ├── components/
│   │   │   ├── ui/              # Shadcn UI components
│   │   │   └── features/         # Feature-specific components
│   │   │       ├── endpoints/    # Endpoint-related components
│   │   │       └── editor/       # Monaco editor wrapper
│   │   ├── lib/
│   │   │   ├── supabase/        # Supabase client and utilities
│   │   │   ├── playwright/      # Playwright executor
│   │   │   └── utils/           # Utility functions
│   │   ├── hooks/               # Custom React hooks
│   │   ├── stores/              # Zustand state management
│   │   └── types/               # TypeScript type definitions
│   ├── public/                   # Static assets
│   ├── templates/                # Playwright script templates
│   └── tests/                    # Test files
├── packages/
│   ├── shared/                   # Shared types and utilities
│   └── playwright-executor/      # Script execution engine
├── docs/                         # Documentation
└── .bmad-core/                   # BMad configuration

```

## Architecture Overview

### Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | Next.js 15.5, React 19 | UI framework |
| Styling | Tailwind CSS v4 | Utility-first CSS |
| Components | Shadcn UI, Radix UI | UI component library |
| State | Zustand, React Query | State management |
| Editor | Monaco Editor | Code editing |
| Backend | Next.js API Routes | REST API |
| Database | Supabase (PostgreSQL) | Data persistence |
| Automation | Playwright | Browser automation |
| Security | QuickJS | Sandboxed execution |

### Key Architectural Patterns

1. **Component-Based Architecture**: Reusable React components with TypeScript
2. **Repository Pattern**: Data access abstracted through service layer
3. **Sandbox Pattern**: User scripts executed in isolated environment
4. **Browser Pool Pattern**: Reusable Playwright instances for performance

### Data Flow

```mermaid
graph LR
    UI[React UI] --> API[API Routes]
    API --> DB[(Supabase)]
    API --> Executor[Script Executor]
    Executor --> Sandbox[QuickJS Sandbox]
    Sandbox --> Playwright[Playwright]
    Playwright --> Target[Target Sites]
```

## Database Setup

### Schema Overview

The application uses two main tables:

1. **endpoints** - Stores endpoint configurations
2. **execution_logs** - Tracks execution history

### Running Migrations

```bash
# Create a new migration
npm run db:migration:create -- migration_name

# Run all pending migrations
npm run db:migrate

# Rollback last migration
npm run db:rollback
```

### Database Schema

See `.ignore/prd.md` for complete schema definition.

## Development Workflow

### Code Style

- **TypeScript**: Strict mode enabled
- **ESLint**: Configured with Next.js rules
- **Prettier**: Auto-formatting on save (VS Code)

### Git Workflow

1. Create feature branch from `main`
   ```bash
   git checkout -b feature/your-feature
   ```

2. Make changes and commit
   ```bash
   git add .
   git commit -m "feat: add new feature"
   ```

3. Push and create PR
   ```bash
   git push origin feature/your-feature
   ```

### Commit Convention

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation
- `style:` - Formatting
- `refactor:` - Code restructuring
- `test:` - Tests
- `chore:` - Maintenance

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run with UI
npm run test:ui

# Run specific test file
npm test -- endpoints.test.ts

# Coverage report
npm run test:coverage
```

### Test Structure

```typescript
// Example test file
import { describe, it, expect } from 'vitest';

describe('Endpoint API', () => {
  it('should create endpoint', async () => {
    // Test implementation
  });
});
```

## Deployment

### Production Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

### Environment Variables

Production requires these environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_APP_URL`

### Deployment Options

1. **Vercel** (Recommended)
   - Connect GitHub repo
   - Set environment variables
   - Deploy automatically on push

2. **Windows Server**
   - Install Node.js
   - Clone repository
   - Run as Windows Service using `node-windows`

3. **Docker**
   ```bash
   docker build -t api-manager .
   docker run -p 3000:3000 api-manager
   ```

## API Development

### Creating New API Routes

1. Create file in `app/src/app/api/`
2. Export named functions for HTTP methods:

```typescript
// app/src/app/api/example/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  return NextResponse.json({ message: 'Hello' });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  return NextResponse.json({ received: body });
}
```

### Adding Playwright Templates

Create template in `app/templates/`:

```javascript
// app/templates/web-scraper.js
async function execute({ page, params }) {
  await page.goto(params.url);
  const title = await page.title();
  return { title };
}
```

## Contributing

### Development Setup

1. Fork the repository
2. Clone your fork
3. Create feature branch
4. Make changes
5. Write/update tests
6. Submit PR

### Code Review Checklist

- [ ] TypeScript types are correct
- [ ] Tests pass
- [ ] Linting passes
- [ ] Documentation updated
- [ ] No console.logs
- [ ] Error handling implemented

## Troubleshooting

### Common Issues

#### 1. Playwright Installation
```bash
# If browsers fail to install
npx playwright install chromium
```

#### 2. Database Connection
- Check Supabase credentials
- Verify network connectivity
- Check Supabase project status

#### 3. Build Errors
```bash
# Clear cache and rebuild
rm -rf .next node_modules
npm install
npm run build
```

#### 4. Type Errors
```bash
# Generate fresh types
npm run type-check
```

### Debug Mode

Set environment variable:
```bash
DEBUG=* npm run dev
```

### Logs

- Development: Console output
- Production: Check `.next/server` logs
- Supabase: Dashboard > Logs

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Playwright Documentation](https://playwright.dev)
- [Supabase Documentation](https://supabase.io/docs)
- [Shadcn UI Components](https://ui.shadcn.com)
- [Project PRD](./.ignore/prd.md)
- [Architecture Document](./.ignore/architecture.md)