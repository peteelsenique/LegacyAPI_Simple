# Security and Performance

## Security Requirements

**Frontend Security:**
- CSP Headers: `default-src 'self'; script-src 'self' 'unsafe-eval' (for Monaco)`
- XSS Prevention: React's built-in escaping, input sanitization
- Secure Storage: No sensitive data in localStorage

**Backend Security:**
- Input Validation: Zod schemas on all endpoints
- Rate Limiting: 100 requests per minute per IP
- CORS Policy: Restricted to application domain

**Script Execution Security:**
- Token Storage: N/A (no auth per PRD)
- VM Isolation: Scripts run in VM2/QuickJS sandbox
- Resource Limits: 256MB memory, 30s timeout

## Performance Optimization

**Frontend Performance:**
- Bundle Size Target: < 200KB initial JS
- Loading Strategy: Code splitting, lazy loading
- Caching Strategy: SWR for data fetching

**Backend Performance:**
- Response Time Target: < 100ms for CRUD, < 30s for execution
- Database Optimization: Indexes on path, active, created_at
- Caching Strategy: Edge caching for static responses
