# Backend Architecture

## Service Architecture

### API Route Organization
```
app/api/
├── endpoints/
│   ├── route.ts              # GET (list), POST (create)
│   └── [id]/
│       └── route.ts          # GET, PUT, DELETE
├── execute/
│   └── [...path]/
│       └── route.ts          # Dynamic execution
├── logs/
│   └── route.ts              # GET execution logs
└── _lib/
    ├── validation.ts         # Request validation
    ├── errors.ts            # Error handling
    └── middleware.ts        # Common middleware
```

### API Route Template
```typescript
// app/api/endpoints/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandler } from '@/api/_lib/middleware';

const CreateEndpointSchema = z.object({
  path: z.string().regex(/^\/api\/[a-z0-9\-\/]+$/),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']),
  name: z.string().min(1).max(255),
  scriptCode: z.string(),
  timeoutSeconds: z.number().min(5).max(300).default(30),
});

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await req.json();
  const data = CreateEndpointSchema.parse(body);
  
  // Business logic here
  const endpoint = await endpointService.create(data);
  
  return NextResponse.json(
    { success: true, data: endpoint },
    { status: 201 }
  );
});
```

## Database Architecture

### Data Access Layer
```typescript
// lib/repositories/endpoint.repository.ts
export class EndpointRepository {
  constructor(private supabase: SupabaseClient) {}
  
  async findAll(params: ListParams) {
    const query = this.supabase
      .from('endpoints')
      .select('*', { count: 'exact' });
    
    if (params.search) {
      query.or(`name.ilike.%${params.search}%,path.ilike.%${params.search}%`);
    }
    
    if (params.method) {
      query.eq('method', params.method);
    }
    
    const { data, error, count } = await query
      .range(
        (params.page - 1) * params.pageSize,
        params.page * params.pageSize - 1
      );
    
    if (error) throw error;
    
    return {
      data,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        totalItems: count || 0,
        totalPages: Math.ceil((count || 0) / params.pageSize),
      },
    };
  }
  
  async create(data: CreateEndpointDto) {
    const { data: endpoint, error } = await this.supabase
      .from('endpoints')
      .insert(data)
      .select()
      .single();
    
    if (error) throw error;
    return endpoint;
  }
}
```

## Script Execution Architecture

```typescript
// lib/playwright-executor.ts
export class PlaywrightExecutor {
  private browserPool: Browser[] = [];
  private maxBrowsers = 5;
  
  async execute(
    endpoint: Endpoint,
    request: ExecutionRequest
  ): Promise<ExecutionResult> {
    const browser = await this.getBrowser();
    const page = await browser.newPage();
    
    try {
      // Build execution context
      const context = {
        request: {
          method: request.method,
          params: request.params,
          body: request.body,
          headers: request.headers,
        },
        page,
        browser,
        utils: {
          sleep: (ms: number) => new Promise(r => setTimeout(r, ms)),
          log: (msg: string) => console.log(msg),
        },
        config: {
          timeout: endpoint.timeoutSeconds,
          endpoint: {
            id: endpoint.id,
            name: endpoint.name,
            path: endpoint.path,
          },
        },
      };
      
      // Execute in sandbox
      const sandbox = new VM({
        timeout: endpoint.timeoutSeconds * 1000,
        sandbox: { context, handleRequest: null },
      });
      
      // Run user script
      sandbox.run(`${endpoint.scriptCode}; handleRequest(context);`);
      
      // Get result
      const result = await sandbox.run('handleRequest(context)');
      
      return {
        success: true,
        data: result,
        executionTime: Date.now() - startTime,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        executionTime: Date.now() - startTime,
      };
    } finally {
      await page.close();
      this.releaseBrowser(browser);
    }
  }
}
```
