# API Contracts

## Request/Response Formats
All API interactions follow the standardized formats defined in the [API Specification Document](./api-specification.md):

- **Success Response:** Includes `success: true`, `data`, and optional `meta` fields
- **Error Response:** Structured with error codes, messages, and request tracking
- **Pagination:** Supports page-based navigation with metadata
- **Validation:** Path regex `/^\/api\/[a-z0-9-\/]+$/`, unique per method

## Script Execution Contract
Scripts receive a standardized context object and must return structured responses:

**Input Context:**
- `request`: Contains method, params, body, headers, URL, IP
- `browser` & `page`: Playwright instances
- `utils`: Helper functions (download, sleep, log)
- `config`: Timeout and endpoint metadata

**Output Format:**
- Required: `success` (boolean), `data` (any)
- Optional: `statusCode`, `headers`, `file` (for downloads), `meta`

## Error Handling
14 defined error codes with appropriate HTTP status mappings:
- Validation errors (400)
- Script errors (400/500/408)
- Resource errors (404/405)
- System errors (500)
- Rate limiting (429)
