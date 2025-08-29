# API Reference

Complete API documentation for the Simple API Endpoint Manager.

## Base URL

```
Development: http://localhost:3000
Production: https://your-domain.com
```

## Authentication

Currently, the API does not require authentication for internal use. In production, implement authentication headers:

```javascript
headers: {
  'Authorization': 'Bearer YOUR_API_KEY'
}
```

## Endpoints

### Endpoint Management API

#### List All Endpoints

```http
GET /api/endpoints
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "path": "/api/weather",
      "method": "GET",
      "name": "Weather Scraper",
      "description": "Gets weather data",
      "is_active": true,
      "timeout_seconds": 30,
      "execution_count": 42,
      "last_executed_at": "2025-01-29T10:00:00Z",
      "created_at": "2025-01-01T10:00:00Z",
      "updated_at": "2025-01-29T10:00:00Z"
    }
  ]
}
```

#### Get Single Endpoint

```http
GET /api/endpoints/{id}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "path": "/api/weather",
    "method": "GET",
    "name": "Weather Scraper",
    "description": "Gets weather data",
    "script_code": "async function execute({page, params}) {...}",
    "is_active": true,
    "timeout_seconds": 30,
    "config": {
      "headers": {},
      "maxRetries": 3,
      "rateLimit": 60
    },
    "execution_count": 42,
    "last_executed_at": "2025-01-29T10:00:00Z",
    "created_at": "2025-01-01T10:00:00Z",
    "updated_at": "2025-01-29T10:00:00Z"
  }
}
```

#### Create Endpoint

```http
POST /api/endpoints
```

**Request Body:**
```json
{
  "path": "/api/new-endpoint",
  "method": "GET",
  "name": "New Endpoint",
  "description": "Description of endpoint",
  "script_code": "async function execute({page, params}) { return {success: true}; }",
  "timeout_seconds": 30,
  "config": {
    "headers": {
      "Content-Type": "application/json"
    },
    "maxRetries": 3,
    "rateLimit": 60
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "new-uuid",
    "path": "/api/new-endpoint",
    "method": "GET",
    "name": "New Endpoint",
    "created_at": "2025-01-29T10:00:00Z"
  }
}
```

#### Update Endpoint

```http
PUT /api/endpoints/{id}
```

**Request Body:**
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "script_code": "async function execute({page, params}) { return {updated: true}; }",
  "is_active": false,
  "timeout_seconds": 60,
  "config": {
    "headers": {
      "X-Custom": "value"
    }
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Updated Name",
    "updated_at": "2025-01-29T11:00:00Z"
  }
}
```

#### Delete Endpoint

```http
DELETE /api/endpoints/{id}
```

**Response:**
```json
{
  "success": true,
  "message": "Endpoint deleted successfully"
}
```

### Dynamic Endpoint Execution

#### Execute Dynamic Endpoint

```http
{METHOD} /api/execute/*
```

The system matches the request path and method to configured endpoints.

**Example GET Request:**
```http
GET /api/execute/weather?city=London&units=metric
```

**Example POST Request:**
```http
POST /api/execute/form-submit
Content-Type: application/json

{
  "username": "john",
  "password": "secret",
  "action": "login"
}
```

**Response (JSON Data):**
```json
{
  "success": true,
  "data": {
    "temperature": 15,
    "condition": "Cloudy",
    "humidity": 65
  },
  "executionTime": 2340,
  "timestamp": "2025-01-29T10:00:00Z"
}
```

**Response (File Download):**
```
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename="report.pdf"

[Binary data]
```

### Execution Logs API

#### Get Execution Logs

```http
GET /api/logs?endpoint_id={id}&limit=50&offset=0
```

**Query Parameters:**
- `endpoint_id` (optional): Filter by endpoint
- `limit` (optional): Number of records (default: 50)
- `offset` (optional): Pagination offset (default: 0)
- `status` (optional): Filter by status (success/failed/timeout)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "log-uuid",
      "endpoint_id": "endpoint-uuid",
      "endpoint_path": "/api/weather",
      "method": "GET",
      "status": "success",
      "request_data": {
        "params": {
          "city": "London"
        }
      },
      "response_data": {
        "temperature": 15
      },
      "duration_ms": 2340,
      "created_at": "2025-01-29T10:00:00Z"
    }
  ],
  "pagination": {
    "total": 150,
    "limit": 50,
    "offset": 0
  }
}
```

#### Get Single Log Entry

```http
GET /api/logs/{id}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "log-uuid",
    "endpoint_id": "endpoint-uuid",
    "endpoint_path": "/api/weather",
    "method": "GET",
    "status": "success",
    "request_data": {
      "params": {
        "city": "London"
      },
      "headers": {
        "User-Agent": "Mozilla/5.0..."
      }
    },
    "response_data": {
      "temperature": 15,
      "condition": "Cloudy"
    },
    "console_logs": [
      "Navigating to weather.com",
      "Page loaded",
      "Data extracted"
    ],
    "error_message": null,
    "error_code": null,
    "duration_ms": 2340,
    "created_at": "2025-01-29T10:00:00Z"
  }
}
```

### Templates API

#### List Available Templates

```http
GET /api/templates
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "web-scraper",
      "name": "Web Scraper",
      "description": "Extract data from websites",
      "category": "scraping",
      "script_code": "async function execute({page, params}) {...}",
      "example_params": {
        "url": "https://example.com"
      }
    }
  ]
}
```

#### Get Template

```http
GET /api/templates/{id}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "web-scraper",
    "name": "Web Scraper",
    "description": "Extract data from websites",
    "category": "scraping",
    "script_code": "async function execute({page, params}) {...}",
    "example_params": {
      "url": "https://example.com"
    },
    "documentation": "## How to use this template..."
  }
}
```

## Script Execution Context

### Available Objects

Scripts have access to these objects:

```javascript
async function execute({ page, params, body, headers }) {
  // page: Playwright Page object
  // params: Query parameters (GET) or parsed from URL
  // body: Request body (POST/PUT/PATCH)
  // headers: Request headers
}
```

### Playwright Page Methods

Common methods available on the `page` object:

```javascript
// Navigation
await page.goto(url, options);
await page.reload();
await page.goBack();
await page.goForward();

// Element interaction
await page.click(selector);
await page.fill(selector, value);
await page.type(selector, text);
await page.selectOption(selector, values);
await page.check(selector);
await page.uncheck(selector);

// Waiting
await page.waitForSelector(selector);
await page.waitForTimeout(ms);
await page.waitForLoadState(state);
await page.waitForURL(url);

// Content extraction
const text = await page.textContent(selector);
const value = await page.inputValue(selector);
const attribute = await page.getAttribute(selector, name);
const isVisible = await page.isVisible(selector);

// Evaluation
const result = await page.evaluate(() => {
  return document.title;
});

// Screenshots
const screenshot = await page.screenshot(options);

// File operations
const [download] = await Promise.all([
  page.waitForEvent('download'),
  page.click('#download')
]);
```

### Return Formats

#### JSON Response
```javascript
return {
  success: true,
  data: {
    key: "value"
  }
};
```

#### File Download
```javascript
return {
  type: "file",
  filename: "document.pdf",
  data: buffer,
  contentType: "application/pdf"
};
```

#### Image Response
```javascript
return {
  type: "image",
  format: "png",
  data: screenshotBuffer
};
```

## Error Responses

### Standard Error Format

```json
{
  "success": false,
  "error": {
    "code": "ENDPOINT_NOT_FOUND",
    "message": "The requested endpoint does not exist",
    "details": {}
  }
}
```

### Error Codes

| Code | Description | HTTP Status |
|------|-------------|------------|
| `ENDPOINT_NOT_FOUND` | Endpoint doesn't exist | 404 |
| `ENDPOINT_INACTIVE` | Endpoint is disabled | 403 |
| `SCRIPT_ERROR` | Script execution failed | 500 |
| `TIMEOUT_ERROR` | Execution timeout exceeded | 408 |
| `VALIDATION_ERROR` | Invalid request data | 400 |
| `RATE_LIMIT_EXCEEDED` | Too many requests | 429 |
| `DATABASE_ERROR` | Database operation failed | 500 |

## Rate Limiting

Rate limits are configured per endpoint:

```json
{
  "config": {
    "rateLimit": 60
  }
}
```

Rate limit headers:
```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1643723400
```

## WebSocket Support (Future)

For real-time updates during long-running scripts:

```javascript
const ws = new WebSocket('ws://localhost:3000/api/ws/execute');

ws.send(JSON.stringify({
  endpoint: '/api/long-task',
  params: { ... }
}));

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Progress:', data);
};
```

## SDK Examples

### JavaScript/TypeScript

```typescript
class EndpointClient {
  private baseUrl: string;

  constructor(baseUrl: string = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
  }

  async executeEndpoint(path: string, options: RequestInit = {}) {
    const response = await fetch(`${this.baseUrl}/api/execute${path}`, options);
    return response.json();
  }

  async createEndpoint(endpoint: EndpointConfig) {
    const response = await fetch(`${this.baseUrl}/api/endpoints`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(endpoint)
    });
    return response.json();
  }
}

// Usage
const client = new EndpointClient();
const result = await client.executeEndpoint('/weather?city=London');
```

### Python

```python
import requests

class EndpointClient:
    def __init__(self, base_url="http://localhost:3000"):
        self.base_url = base_url
    
    def execute_endpoint(self, path, method="GET", **kwargs):
        url = f"{self.base_url}/api/execute{path}"
        response = requests.request(method, url, **kwargs)
        return response.json()
    
    def create_endpoint(self, endpoint_config):
        url = f"{self.base_url}/api/endpoints"
        response = requests.post(url, json=endpoint_config)
        return response.json()

# Usage
client = EndpointClient()
result = client.execute_endpoint("/weather", params={"city": "London"})
```

### cURL

```bash
# Execute endpoint
curl -X GET "http://localhost:3000/api/execute/weather?city=London"

# Create endpoint
curl -X POST "http://localhost:3000/api/endpoints" \
  -H "Content-Type: application/json" \
  -d '{
    "path": "/api/test",
    "method": "GET",
    "name": "Test Endpoint",
    "script_code": "async function execute() { return {test: true}; }"
  }'

# With authentication (future)
curl -X GET "http://localhost:3000/api/execute/weather?city=London" \
  -H "Authorization: Bearer YOUR_API_KEY"
```