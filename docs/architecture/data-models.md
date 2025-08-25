# Data Models

## Endpoint Model

**Purpose:** Represents user-created API endpoints with their configuration and scripts

**Key Attributes:**
- `id`: UUID - Unique identifier
- `path`: string - API endpoint path (e.g., /api/scrape-product)
- `method`: enum - HTTP method (GET, POST, PUT, DELETE, PATCH)
- `name`: string - Human-readable endpoint name
- `scriptCode`: string - JavaScript Playwright script
- `config`: JSON - Headers, retry, rate limit configuration

### TypeScript Interface
```typescript
interface Endpoint {
  id: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  name: string;
  description?: string;
  scriptCode: string;
  timeoutSeconds: number;
  isActive: boolean;
  config?: {
    headers?: Record<string, string>;
    maxRetries?: number;
    rateLimit?: {
      requests: number;
      windowMs: number;
    };
  };
  lastExecutedAt?: Date;
  executionCount: number;
  createdAt: Date;
  updatedAt: Date;
}
```

### Relationships
- One-to-many with ExecutionLog

## ExecutionLog Model

**Purpose:** Tracks all endpoint executions for debugging and analytics

**Key Attributes:**
- `id`: UUID - Unique identifier
- `endpointId`: UUID - Reference to endpoint
- `status`: enum - Execution result (success, failed, timeout)
- `requestData`: JSON - Input parameters and headers
- `responseData`: JSON - Script output
- `durationMs`: number - Execution time in milliseconds

### TypeScript Interface
```typescript
interface ExecutionLog {
  id: string;
  endpointId: string;
  endpointPath: string;
  method: string;
  status: 'success' | 'failed' | 'timeout';
  requestData: {
    params?: Record<string, any>;
    body?: any;
    headers?: Record<string, string>;
  };
  responseData?: any;
  errorMessage?: string;
  errorCode?: string;
  durationMs: number;
  consoleLogs?: string[];
  createdAt: Date;
}
```

### Relationships
- Many-to-one with Endpoint
