# Error Handling Strategy

## Error Flow

```mermaid
sequenceDiagram
    participant Script
    participant Sandbox
    participant API
    participant Client
    
    Script->>Sandbox: Throw error
    Sandbox->>Sandbox: Catch & wrap
    Sandbox->>API: Return error result
    API->>API: Log to database
    API->>API: Format error response
    API->>Client: HTTP error + details
    Client->>Client: Display error UI
```

## Error Response Format
```typescript
interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: string;
    requestId: string;
  };
}
```

## Frontend Error Handling
```typescript
// lib/error-handler.ts
export function handleApiError(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return 'An unexpected error occurred';
}
```

## Backend Error Handling
```typescript
// api/_lib/errors.ts
export class ApiError extends Error {
  constructor(
    public code: string,
    public statusCode: number,
    message: string,
    public details?: any
  ) {
    super(message);
  }
}

export function withErrorHandler(handler: Function) {
  return async (req: NextRequest) => {
    try {
      return await handler(req);
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: error.code,
              message: error.message,
              details: error.details,
              timestamp: new Date().toISOString(),
            },
          },
          { status: error.statusCode }
        );
      }
      // Generic error handling
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'An unexpected error occurred',
          },
        },
        { status: 500 }
      );
    }
  };
}
```
