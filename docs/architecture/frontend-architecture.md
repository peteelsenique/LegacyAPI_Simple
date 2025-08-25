# Frontend Architecture

## Component Architecture

### Component Organization
```
src/components/
├── ui/                    # Shadcn UI components
│   ├── button.tsx
│   ├── card.tsx
│   └── table.tsx
├── features/              # Feature-specific components
│   ├── endpoints/
│   │   ├── EndpointList.tsx
│   │   ├── EndpointForm.tsx
│   │   └── EndpointCard.tsx
│   ├── editor/
│   │   ├── ScriptEditor.tsx
│   │   └── EditorToolbar.tsx
│   └── logs/
│       ├── LogsTable.tsx
│       └── LogDetails.tsx
└── layout/               # Layout components
    ├── Navigation.tsx
    └── Layout.tsx
```

### Component Template
```typescript
// Example component structure
import { FC } from 'react';
import { cn } from '@/lib/utils';

interface ComponentProps {
  className?: string;
  // Component-specific props
}

export const Component: FC<ComponentProps> = ({ 
  className,
  ...props 
}) => {
  // Component logic
  
  return (
    <div className={cn('default-styles', className)}>
      {/* Component JSX */}
    </div>
  );
};
```

## State Management Architecture

### State Structure
```typescript
// stores/endpoint.store.ts
interface EndpointStore {
  endpoints: Endpoint[];
  selectedEndpoint: Endpoint | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchEndpoints: () => Promise<void>;
  createEndpoint: (data: CreateEndpointDto) => Promise<void>;
  updateEndpoint: (id: string, data: UpdateEndpointDto) => Promise<void>;
  deleteEndpoint: (id: string) => Promise<void>;
  selectEndpoint: (endpoint: Endpoint | null) => void;
}
```

### State Management Patterns
- Use Zustand for global state (endpoints, execution logs)
- Use React Query for server state caching
- Use local state for form and UI state
- Implement optimistic updates for better UX

## Routing Architecture

### Route Organization
```
app/
├── page.tsx                    # Dashboard
├── endpoints/
│   ├── page.tsx               # List endpoints
│   ├── new/
│   │   └── page.tsx           # Create endpoint
│   └── [id]/
│       └── page.tsx           # Edit endpoint
├── logs/
│   └── page.tsx               # Execution logs
└── api/
    ├── endpoints/
    │   └── route.ts
    └── execute/
        └── [...path]/
            └── route.ts
```

### Protected Route Pattern
```typescript
// Since no auth required per PRD, no protected routes needed
// Future consideration for basic auth:
export function withAuth<P extends object>(
  Component: ComponentType<P>
) {
  return (props: P) => {
    // Auth check logic here
    return <Component {...props} />;
  };
}
```

## Frontend Services Layer

### API Client Setup
```typescript
// lib/api-client.ts
class ApiClient {
  private baseUrl = process.env.NEXT_PUBLIC_API_URL || '/api';
  
  private async request<T>(
    path: string,
    options?: RequestInit
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
    
    if (!response.ok) {
      throw new ApiError(response);
    }
    
    return response.json();
  }
  
  get<T>(path: string) {
    return this.request<T>(path);
  }
  
  post<T>(path: string, data: any) {
    return this.request<T>(path, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export const apiClient = new ApiClient();
```

### Service Example
```typescript
// services/endpoint.service.ts
export class EndpointService {
  async list(params?: ListParams) {
    const query = new URLSearchParams(params);
    return apiClient.get<PaginatedResponse<Endpoint>>(
      `/endpoints?${query}`
    );
  }
  
  async create(data: CreateEndpointDto) {
    return apiClient.post<Endpoint>('/endpoints', data);
  }
  
  async execute(path: string, data?: any) {
    const method = data ? 'POST' : 'GET';
    return apiClient.request(`/execute/${path}`, {
      method,
      body: data ? JSON.stringify(data) : undefined,
    });
  }
}
```
