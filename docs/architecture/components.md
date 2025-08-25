# Components

## Frontend Components

**Responsibility:** User interface for endpoint management and script editing

**Key Interfaces:**
- Endpoint CRUD operations
- Monaco editor integration
- Real-time syntax validation
- Test execution UI

**Dependencies:** React, Next.js, Shadcn UI, Monaco Editor

**Technology Stack:** TypeScript, React 19, Tailwind CSS 4

## API Gateway

**Responsibility:** Route handling and request validation for all API operations

**Key Interfaces:**
- `/api/endpoints/*` - CRUD operations
- `/api/execute/*` - Dynamic endpoint execution
- `/api/logs` - Execution history

**Dependencies:** Next.js API Routes, Zod validation

**Technology Stack:** Next.js 15 API Routes, TypeScript

## Script Executor

**Responsibility:** Safe execution of user-provided Playwright scripts

**Key Interfaces:**
- `execute(script, context)` - Run script with context
- `validateScript(code)` - Syntax validation
- `createContext(request)` - Build execution context

**Dependencies:** VM2/QuickJS, Playwright

**Technology Stack:** Node.js, Playwright, VM2 or QuickJS

## Playwright Manager

**Responsibility:** Browser pool management and resource optimization

**Key Interfaces:**
- `getBrowser()` - Get browser from pool
- `releaseBrowser()` - Return browser to pool
- `createPage()` - Create new page instance

**Dependencies:** Playwright

**Technology Stack:** Playwright with Chromium

## Data Service

**Responsibility:** Database operations and query optimization

**Key Interfaces:**
- `EndpointRepository` - CRUD for endpoints
- `LogRepository` - Execution log operations
- `QueryBuilder` - Dynamic query construction

**Dependencies:** Supabase client

**Technology Stack:** Supabase JS client, PostgreSQL

## Component Diagram

```mermaid
graph LR
    subgraph "Frontend"
        UI[React UI]
        Editor[Monaco Editor]
        State[Zustand Store]
    end
    
    subgraph "API Layer"
        Gateway[API Gateway]
        Validator[Request Validator]
    end
    
    subgraph "Business Logic"
        EndpointService[Endpoint Service]
        ExecutorService[Executor Service]
        LogService[Log Service]
    end
    
    subgraph "Execution Engine"
        Sandbox[VM Sandbox]
        PlaywrightMgr[Playwright Manager]
        BrowserPool[Browser Pool]
    end
    
    subgraph "Data Layer"
        Repository[Repository Layer]
        Supabase[Supabase Client]
    end
    
    UI --> State
    Editor --> UI
    UI --> Gateway
    Gateway --> Validator
    Validator --> EndpointService
    Validator --> ExecutorService
    ExecutorService --> Sandbox
    Sandbox --> PlaywrightMgr
    PlaywrightMgr --> BrowserPool
    EndpointService --> Repository
    LogService --> Repository
    Repository --> Supabase
```
