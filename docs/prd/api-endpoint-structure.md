# API Endpoint Structure

## Dynamic Endpoint Execution
When a user-created endpoint is called, it follows this flow:

1. **Request:** `GET/POST https://app.local/api/execute/[endpoint-path]`
2. **Middleware:** Validates endpoint exists and is active
3. **Execution:** Runs Playwright script with request data
4. **Response:** Returns script output or error

## Internal API Routes
- `GET /api/endpoints` - List all endpoints
- `POST /api/endpoints` - Create new endpoint
- `GET /api/endpoints/[id]` - Get single endpoint
- `PUT /api/endpoints/[id]` - Update endpoint
- `DELETE /api/endpoints/[id]` - Delete endpoint
- `GET /api/logs` - Get execution logs
- `POST /api/execute/[...path]` - Execute dynamic endpoint
