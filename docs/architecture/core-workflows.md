# Core Workflows

## Endpoint Creation Workflow

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant API
    participant Validator
    participant DB
    
    User->>UI: Create new endpoint
    UI->>UI: Validate form inputs
    UI->>API: POST /api/endpoints
    API->>Validator: Validate script syntax
    Validator->>Validator: Parse JavaScript
    Validator-->>API: Validation result
    alt Valid Script
        API->>DB: Insert endpoint
        DB-->>API: Endpoint created
        API-->>UI: 201 Created
        UI-->>User: Success message
    else Invalid Script
        API-->>UI: 400 Bad Request
        UI-->>User: Show errors
    end
```

## Script Execution Workflow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Executor
    participant Sandbox
    participant Playwright
    participant Target
    
    Client->>API: GET /api/execute/scraper
    API->>API: Find endpoint config
    API->>Executor: Execute script
    Executor->>Sandbox: Create isolated context
    Sandbox->>Playwright: Get browser instance
    Playwright->>Playwright: Create new page
    Sandbox->>Sandbox: Inject context
    Sandbox->>Target: Navigate & scrape
    Target-->>Sandbox: Page data
    Sandbox-->>Executor: Script result
    Executor->>API: Format response
    API->>API: Log execution
    API-->>Client: 200 OK + data
```
