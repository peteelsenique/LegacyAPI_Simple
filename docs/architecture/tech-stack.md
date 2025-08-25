# Tech Stack

## Technology Stack Table

| Category | Technology | Version | Purpose | Rationale |
|----------|------------|---------|---------|-----------|
| Frontend Language | TypeScript | 5.x | Type-safe development | Catches errors at compile time, improves IDE support |
| Frontend Framework | Next.js | 15.5.0 | React framework with SSR/SSG | Already initialized, provides fullstack capabilities |
| UI Component Library | Shadcn UI | Latest | Accessible components | Customizable, lightweight, Tailwind-based |
| State Management | Zustand | 4.x | Client state management | Simple, TypeScript-friendly, minimal boilerplate |
| Backend Language | TypeScript | 5.x | Type-safe backend | Shared types with frontend |
| Backend Framework | Next.js API Routes | 15.5.0 | Serverless API endpoints | Integrated with frontend, automatic scaling |
| API Style | REST | - | HTTP API | Simple, well-understood, matches PRD requirements |
| Database | PostgreSQL (Supabase) | 15.x | Primary data store | ACID compliance, complex queries, JSON support |
| Cache | Vercel Edge Cache | - | Response caching | Built-in, automatic, global distribution |
| File Storage | Supabase Storage | - | File/blob storage | Integrated with database, S3-compatible |
| Authentication | None (Internal) | - | No auth required | Internal tool per PRD requirements |
| Frontend Testing | Vitest | 1.x | Unit/integration tests | Fast, ESM-native, Jest-compatible |
| Backend Testing | Vitest | 1.x | API tests | Same as frontend for consistency |
| E2E Testing | Playwright | 1.48.x | End-to-end tests | Already used for automation, doubles as test tool |
| Build Tool | Vite (via Next.js) | 5.x | Asset bundling | Built into Next.js 15 with Turbopack |
| Bundler | Turbopack | Built-in | Fast bundling | Next.js 15 default, faster than Webpack |
| IaC Tool | Vercel CLI | Latest | Deployment config | Simple, integrated with platform |
| CI/CD | GitHub Actions | - | Automated deployment | Free, integrated with GitHub |
| Monitoring | Vercel Analytics | - | Performance monitoring | Built-in, real user metrics |
| Logging | Vercel Logs | - | Application logs | Automatic, structured, searchable |
| CSS Framework | Tailwind CSS | 4.x | Utility-first CSS | Already configured, works with Shadcn |
