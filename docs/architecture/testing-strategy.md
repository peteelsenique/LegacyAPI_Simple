# Testing Strategy

## Testing Pyramid
```
        E2E Tests
       /        \
    Integration Tests
    /              \
Frontend Unit    Backend Unit
```

## Test Organization

### Frontend Tests
```
app/src/__tests__/
├── components/
│   └── EndpointForm.test.tsx
├── services/
│   └── endpoint.service.test.ts
└── stores/
    └── endpoint.store.test.ts
```

### Backend Tests
```
app/src/api/__tests__/
├── endpoints/
│   └── route.test.ts
├── execute/
│   └── route.test.ts
└── lib/
    └── playwright-executor.test.ts
```

### E2E Tests
```
tests/e2e/
├── endpoint-creation.spec.ts
├── script-execution.spec.ts
└── error-scenarios.spec.ts
```

## Test Examples

### Frontend Component Test
```typescript
import { render, screen } from '@testing-library/react';
import { EndpointForm } from '@/components/features/endpoints/EndpointForm';

describe('EndpointForm', () => {
  it('validates path format', async () => {
    render(<EndpointForm />);
    const input = screen.getByLabelText('Path');
    await userEvent.type(input, 'invalid path');
    expect(screen.getByText(/must start with \/api\//)).toBeInTheDocument();
  });
});
```

### Backend API Test
```typescript
import { POST } from '@/app/api/endpoints/route';

describe('POST /api/endpoints', () => {
  it('creates endpoint with valid data', async () => {
    const req = new Request('http://localhost/api/endpoints', {
      method: 'POST',
      body: JSON.stringify({
        path: '/api/test',
        method: 'GET',
        name: 'Test Endpoint',
        scriptCode: 'return { success: true }',
      }),
    });
    
    const res = await POST(req);
    expect(res.status).toBe(201);
  });
});
```

### E2E Test
```typescript
import { test, expect } from '@playwright/test';

test('create and execute endpoint', async ({ page }) => {
  await page.goto('/endpoints/new');
  await page.fill('[name="path"]', '/api/test-scraper');
  await page.fill('[name="name"]', 'Test Scraper');
  await page.click('button[type="submit"]');
  
  await expect(page).toHaveURL('/endpoints');
  await expect(page.locator('text=Test Scraper')).toBeVisible();
});
```
