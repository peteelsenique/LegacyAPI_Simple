# Epic 2: Core Feature Implementation

## Epic Overview
**Epic ID:** EPIC-002  
**Title:** Core Feature Implementation  
**Priority:** P0 - Critical  
**Status:** Not Started  
**Target Sprint:** Sprint 2-3  
**Estimated Effort:** 21 Story Points  
**Dependencies:** Epic 1 must be completed  

## Business Value
Deliver the core functionality that allows users to create, manage, and execute API endpoints backed by Playwright automation scripts. This epic transforms the architectural foundation into a working product that provides immediate value to users.

## Success Criteria
- [ ] Users can create and manage API endpoints through web UI
- [ ] Endpoints execute Playwright scripts when called via HTTP
- [ ] Scripts can accept parameters and return structured data
- [ ] Execution history is tracked and viewable
- [ ] File downloads are supported
- [ ] Error handling provides clear feedback

## Prerequisites
- Epic 1 completed (all dependencies installed)
- Database schema created and accessible
- API structure established
- Script sandbox operational

---

## User Stories

### Story 2.1: Create Endpoint Management UI
**Story Points:** 3  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Build the main interface for viewing and managing all API endpoints with search, filter, and bulk operations.

**Acceptance Criteria:**
- [ ] Endpoint list page at `/endpoints`
- [ ] Paginated table with 20 items per page
- [ ] Search by name or path
- [ ] Filter by method and active status
- [ ] Bulk enable/disable functionality
- [ ] Navigation to create/edit pages
- [ ] Delete confirmation dialog
- [ ] Loading and empty states

**Technical Implementation:**
```typescript
// app/src/app/endpoints/page.tsx
interface EndpointListProps {
  endpoints: EndpointSummary[];
  pagination: PaginationMeta;
}

// Features to implement:
- Server-side data fetching with searchParams
- Optimistic UI updates for status changes
- Keyboard navigation support
- Responsive mobile view
```

**UI Components Needed:**
- DataTable with sorting
- SearchInput with debounce
- FilterDropdown for method/status
- BulkActionBar
- ConfirmDialog for deletions

---

### Story 2.2: Build Endpoint Editor
**Story Points:** 5  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Create comprehensive form for creating and editing endpoints with integrated Monaco editor for script development.

**Acceptance Criteria:**
- [ ] Create page at `/endpoints/new`
- [ ] Edit page at `/endpoints/[id]`
- [ ] Path validation with regex feedback
- [ ] Monaco editor with Playwright IntelliSense
- [ ] Real-time JavaScript syntax validation
- [ ] Script template dropdown
- [ ] Save with validation feedback
- [ ] Unsaved changes warning
- [ ] Test execution panel

**Technical Implementation:**
```typescript
// Key Features:
interface EndpointFormData {
  path: string;           // Validated against /^\/api\/[a-z0-9-\/]+$/
  method: HttpMethod;
  name: string;
  description?: string;
  scriptCode: string;
  timeoutSeconds: number; // 5-300, slider input
  isActive: boolean;
}

// Monaco Editor Config:
- Language: JavaScript
- Theme: VS Dark (matches app theme)
- Suggestions: Playwright API types
- Validation: ESLint integration
- Format on save: Prettier
```

**Script Templates:**
1. Basic Web Scraper
2. Form Submission
3. File Download
4. API Chain
5. Data Extraction

---

### Story 2.3: Implement CRUD API Routes
**Story Points:** 2  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Create all backend API routes for endpoint management following the API specification.

**Acceptance Criteria:**
- [ ] GET /api/endpoints - List with pagination
- [ ] GET /api/endpoints/[id] - Single endpoint
- [ ] POST /api/endpoints - Create with validation
- [ ] PUT /api/endpoints/[id] - Update
- [ ] DELETE /api/endpoints/[id] - Soft delete
- [ ] Proper error responses per spec
- [ ] Request validation with Zod
- [ ] Database transaction support

**Implementation Details:**
```typescript
// app/api/endpoints/route.ts
export async function GET(request: Request) {
  // Parse query params
  // Build Supabase query with filters
  // Return paginated response
}

export async function POST(request: Request) {
  // Validate request body
  // Check path uniqueness
  // Validate JavaScript syntax
  // Insert to database
  // Return created endpoint
}
```

**Validation Rules:**
- Path: `/^\/api\/[a-z0-9-\/]+$/`
- Name: 1-255 characters
- Script: Valid JavaScript
- Timeout: 5-300 seconds

---

### Story 2.4: Create Script Execution Engine
**Story Points:** 5  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Build the core engine that executes Playwright scripts in response to API calls with proper isolation and error handling.

**Acceptance Criteria:**
- [ ] Dynamic route handler at `/api/execute/[...path]`
- [ ] Script context injection working
- [ ] Playwright browser pool management
- [ ] Timeout enforcement
- [ ] Memory limit enforcement
- [ ] Error capture and formatting
- [ ] Execution logging to database
- [ ] Concurrent execution support (max 5)

**Technical Implementation:**
```typescript
// lib/playwright-executor.ts
class PlaywrightExecutor {
  private browserPool: Browser[];
  private activeSessions: Map<string, ExecutionSession>;
  
  async execute(endpoint: Endpoint, request: ExecutionRequest): Promise<ExecutionResult> {
    // 1. Get browser from pool
    // 2. Create new page
    // 3. Build context object
    // 4. Execute script in sandbox
    // 5. Capture result/error
    // 6. Log to database
    // 7. Clean up resources
    // 8. Return formatted response
  }
}

// Context object structure:
const context = {
  request: {
    method: request.method,
    params: extractParams(request),
    body: request.body,
    headers: request.headers,
    url: request.url,
    ip: request.ip
  },
  browser: browser,
  page: page,
  utils: {
    download: downloadHelper,
    sleep: sleepHelper,
    log: logHelper
  },
  config: {
    timeout: endpoint.timeoutSeconds,
    endpoint: {
      id: endpoint.id,
      name: endpoint.name,
      path: endpoint.path
    }
  }
};
```

**Browser Pool Configuration:**
- Min browsers: 1
- Max browsers: 5
- Idle timeout: 30 seconds
- Recycle after: 50 executions

---

### Story 2.5: Add Parameter Handling
**Story Points:** 1  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Implement parameter extraction and injection for dynamic script execution.

**Acceptance Criteria:**
- [ ] Query parameters extracted from GET requests
- [ ] Body parameters parsed from POST/PUT
- [ ] Path parameters extracted from dynamic routes
- [ ] Headers accessible in context
- [ ] Parameter validation support
- [ ] Type coercion for common types

**Implementation:**
```typescript
function extractParams(request: Request): RequestParams {
  const url = new URL(request.url);
  const queryParams = Object.fromEntries(url.searchParams);
  const pathParams = extractPathParams(url.pathname);
  const bodyParams = request.method !== 'GET' ? await request.json() : {};
  
  return {
    ...queryParams,
    ...pathParams,
    ...bodyParams
  };
}
```

---

### Story 2.6: Implement File Downloads
**Story Points:** 2  
**Priority:** P1  
**Status:** Not Started

**Description:**  
Enable scripts to trigger and return file downloads with proper headers and streaming.

**Acceptance Criteria:**
- [ ] Scripts can return file buffer with metadata
- [ ] Content-Type header set correctly
- [ ] Content-Disposition for filename
- [ ] Large file streaming support
- [ ] Temporary file cleanup
- [ ] Download progress tracking

**Implementation:**
```typescript
// Script return format for files:
return {
  success: true,
  file: {
    buffer: downloadedBuffer,
    filename: 'report.pdf',
    mimeType: 'application/pdf'
  }
};

// API response handling:
if (result.file) {
  return new Response(result.file.buffer, {
    headers: {
      'Content-Type': result.file.mimeType,
      'Content-Disposition': `attachment; filename="${result.file.filename}"`,
      'Content-Length': result.file.buffer.length
    }
  });
}
```

---

### Story 2.7: Build Execution Logs Viewer
**Story Points:** 2  
**Priority:** P1  
**Status:** Not Started

**Description:**  
Create interface for viewing and analyzing execution history with filtering and detail views.

**Acceptance Criteria:**
- [ ] Logs page at `/logs`
- [ ] Paginated table with 50 items per page
- [ ] Filter by endpoint, status, date range
- [ ] Expandable row for details
- [ ] Request/response JSON viewer
- [ ] Export to CSV functionality
- [ ] Real-time updates via polling

**UI Components:**
- LogsTable with expandable rows
- DateRangePicker
- StatusBadge (success/failed/timeout)
- JsonViewer with syntax highlighting
- ExportButton

---

### Story 2.8: Add Test Execution Feature
**Story Points:** 1  
**Priority:** P1  
**Status:** Not Started

**Description:**  
Allow users to test endpoints before saving with sample data and immediate feedback.

**Acceptance Criteria:**
- [ ] Test button in endpoint editor
- [ ] Test data input panel
- [ ] Execution progress indicator
- [ ] Result display with timing
- [ ] Console log output
- [ ] Error stack trace (dev mode)
- [ ] Save test as example

**Implementation:**
```typescript
// Test execution panel features:
interface TestPanel {
  endpoint: UnsavedEndpoint;
  testData: {
    params?: Record<string, any>;
    body?: any;
    headers?: Record<string, string>;
  };
  onExecute: () => Promise<TestResult>;
  onSaveExample: (example: TestExample) => void;
}
```

---

## Testing Strategy

### Unit Tests
- API route handlers
- Validation functions
- Parameter extraction
- Response formatters

### Integration Tests
- Endpoint CRUD operations
- Script execution flow
- Database operations
- File download handling

### E2E Tests
- Create endpoint workflow
- Execute endpoint via API
- View execution logs
- Error scenarios

---

## Performance Requirements
- Endpoint list loads in < 500ms
- Script execution starts in < 1s
- Monaco editor loads in < 2s
- API responses in < 100ms (excluding script execution)

---

## Definition of Done
- [ ] All acceptance criteria met
- [ ] Unit tests written and passing
- [ ] Integration tests for critical paths
- [ ] Code reviewed and approved
- [ ] Documentation updated
- [ ] Performance requirements met
- [ ] Accessibility standards met (WCAG 2.1 AA)

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Monaco editor bundle size | Medium | Lazy load editor component |
| Script execution bottleneck | High | Implement browser pool and queuing |
| Memory leaks in long-running scripts | High | Force cleanup after timeout |
| Malicious script execution | Critical | Strict sandboxing and resource limits |
| Database connection pool exhaustion | Medium | Connection pooling and query optimization |

---

## Future Enhancements (Post-MVP)
- Script version history
- Collaborative editing
- API key authentication
- Webhook notifications
- Script marketplace/sharing
- Advanced scheduling
- Result caching
- GraphQL endpoint support

---

## Notes
- Consider implementing optimistic UI updates for better UX
- Add telemetry for script execution metrics
- Create script examples library
- Document common Playwright patterns
- Consider adding a visual script builder in future