# Coding Standards

## Critical Fullstack Rules

- **Type Sharing:** Always define types in packages/shared and import from there
- **API Calls:** Never make direct HTTP calls - use the service layer
- **Environment Variables:** Access only through config objects, never process.env directly
- **Error Handling:** All API routes must use the standard error handler
- **State Updates:** Never mutate state directly - use proper state management patterns
- **Script Validation:** Always validate JavaScript syntax before saving
- **Resource Cleanup:** Always close Playwright pages and return browsers to pool

## Naming Conventions

| Element | Frontend | Backend | Example |
|---------|----------|---------|---------|
| Components | PascalCase | - | `EndpointList.tsx` |
| Hooks | camelCase with 'use' | - | `useEndpoints.ts` |
| API Routes | - | kebab-case | `/api/endpoint-logs` |
| Database Tables | - | snake_case | `execution_logs` |
