# Unified Project Structure

```
LegacyAPI_Simple/
├── .github/                    # CI/CD workflows
│   └── workflows/
│       ├── ci.yaml
│       └── deploy.yaml
├── app/                        # Next.js application
│   ├── src/
│   │   ├── app/               # App router pages
│   │   │   ├── api/           # API routes
│   │   │   ├── endpoints/     # Endpoint management pages
│   │   │   ├── logs/          # Logs pages
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── components/        # React components
│   │   │   ├── ui/           # Shadcn UI
│   │   │   ├── features/     # Feature components
│   │   │   └── layout/       # Layout components
│   │   ├── lib/              # Utilities and services
│   │   │   ├── api-client.ts
│   │   │   ├── supabase.ts
│   │   │   ├── playwright-executor.ts
│   │   │   └── utils.ts
│   │   ├── services/         # Service layer
│   │   ├── stores/           # Zustand stores
│   │   └── types/            # TypeScript types
│   ├── public/               # Static assets
│   ├── tests/                # Test files
│   └── package.json
├── packages/                  # Shared packages
│   ├── shared/               # Shared types/utils
│   │   ├── src/
│   │   │   ├── types/
│   │   │   └── constants/
│   │   └── package.json
│   └── playwright-executor/  # Execution engine
│       ├── src/
│       └── package.json
├── docs/                     # Documentation
│   ├── prd.md
│   ├── api-specification.md
│   ├── architecture.md
│   ├── epic-1-architectural-foundation.md
│   └── epic-2-core-features.md
├── .env.example
├── package.json              # Root package.json
├── tsconfig.json
└── README.md
```
