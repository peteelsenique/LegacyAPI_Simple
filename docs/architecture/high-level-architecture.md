# High Level Architecture

## Technical Summary

The Simple API Endpoint Manager employs a **serverless-first architecture** using Next.js 15.5.0 as a fullstack framework deployed on Vercel, with Supabase providing PostgreSQL database and real-time capabilities. The frontend leverages React with TypeScript for type safety, Shadcn UI for consistent components, and Monaco Editor for in-browser code editing. The backend uses Next.js API routes with Playwright for browser automation, executed in isolated VM contexts for security. This architecture achieves the PRD goals by providing a simple, scalable solution for creating dynamic API endpoints without complex infrastructure management.

## Platform and Infrastructure Choice

**Platform:** Vercel + Supabase  
**Key Services:** 
- Vercel: Hosting, Edge Functions, CDN
- Supabase: PostgreSQL, Real-time subscriptions, Row Level Security
- Playwright Cloud: Browser automation execution

**Deployment Host and Regions:** 
- Primary: Vercel Edge Network (Global)
- Database: Supabase (US-East-1 primary, with read replicas as needed)
- Fallback: Windows Server for on-premise deployment

## Repository Structure

**Structure:** Monorepo with app directory structure  
**Monorepo Tool:** npm workspaces (built into npm 7+)  
**Package Organization:** 
- `/app` - Main Next.js application
- `/packages/shared` - Shared types and utilities
- `/packages/playwright-executor` - Script execution engine

## High Level Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        Browser[Web Browser]
        Monaco[Monaco Editor]
    end
    
    subgraph "Edge Network"
        CDN[Vercel CDN]
        Edge[Edge Functions]
    end
    
    subgraph "Application Layer"
        NextJS[Next.js App<br/>React + TypeScript]
        API[API Routes<br/>Next.js 15]
    end
    
    subgraph "Execution Layer"
        VM[VM2/QuickJS<br/>Sandbox]
        Playwright[Playwright<br/>Browser Pool]
    end
    
    subgraph "Data Layer"
        Supabase[(Supabase<br/>PostgreSQL)]
        Cache[Edge Cache]
    end
    
    subgraph "External"
        Target[Target Websites]
    end
    
    Browser --> CDN
    CDN --> NextJS
    Monaco --> NextJS
    NextJS --> API
    API --> VM
    VM --> Playwright
    Playwright --> Target
    API --> Supabase
    API --> Cache
    NextJS --> Supabase
```

## Architectural Patterns

- **Jamstack Architecture:** Static generation with dynamic API routes - *Rationale:* Optimal performance with serverless scalability
- **Component-Based UI:** Reusable React components with TypeScript - *Rationale:* Maintainability and type safety across the application
- **Repository Pattern:** Abstract data access through service layer - *Rationale:* Enables testing and potential database migration
- **Script Sandbox Pattern:** Isolated execution environment for user scripts - *Rationale:* Security isolation preventing malicious code execution
- **Browser Pool Pattern:** Reusable Playwright instances - *Rationale:* Performance optimization reducing cold starts
- **API Gateway Pattern:** Centralized endpoint execution through `/api/execute/*` - *Rationale:* Unified entry point for dynamic endpoints
