# HTML Form Submission Sample Endpoint

## Overview

The HTML Form Submission Sample endpoint demonstrates how to automate web form interactions using Playwright MCP. This endpoint accepts username and password parameters, navigates to a test website, fills and submits a form, and returns the results as structured JSON.

## Endpoint Details

- **Path**: `/api/samples/form-submission`
- **Methods**: GET, POST
- **Response Type**: JSON
- **Timeout**: 60 seconds

## Parameters

| Parameter | Type   | Required | Description                     |
|-----------|--------|----------|---------------------------------|
| username  | string | Yes      | Username for form submission    |
| password  | string | Yes      | Password for form submission    |

## Usage Examples

### POST Request with JSON Body

```bash
curl -X POST http://localhost:3000/api/samples/form-submission \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "testpass123"
  }'
```

### GET Request with Query Parameters

```bash
curl "http://localhost:3000/api/samples/form-submission?username=testuser&password=testpass123"
```

### Using JavaScript/TypeScript

```typescript
// POST request
const response = await fetch('http://localhost:3000/api/samples/form-submission', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    username: 'testuser',
    password: 'testpass123'
  })
});

const result = await response.json();
console.log(result);

// GET request
const response = await fetch('http://localhost:3000/api/samples/form-submission?username=testuser&password=testpass123');
const result = await response.json();
```

## Response Format

### Successful Response (200 OK)

```json
{
  "success": true,
  "data": {
    "submittedValues": {
      "username": "testuser",
      "password": "testpass123"
    },
    "pageTitle": "Processed Form Details",
    "successMessage": "Processed Form Details"
  },
  "timestamp": "2025-01-28T10:30:00.000Z"
}
```

### Error Response - Missing Parameters (400 Bad Request)

```json
{
  "success": false,
  "error": "Missing required parameters: username, password",
  "statusCode": 400,
  "timestamp": "2025-01-28T10:30:00.000Z"
}
```

### Error Response - Script Execution Failure (500 Internal Server Error)

```json
{
  "success": false,
  "error": "Script execution failed: <error details>",
  "statusCode": 500,
  "timestamp": "2025-01-28T10:30:00.000Z"
}
```

## How It Works

1. **Parameter Extraction**: The endpoint extracts username and password from either the request body (POST) or query parameters (GET)

2. **Validation**: Validates that both required parameters are present

3. **Navigation**: Uses Playwright MCP to navigate to `https://testpages.eviltester.com/styled/index.html`

4. **Link Click**: Finds and clicks the "HTML Form Example" link (not using direct URL navigation)

5. **Form Filling**: Fills the username and password fields with the provided parameters

6. **Form Submission**: Clicks the submit button to process the form

7. **Result Extraction**: Extracts the submitted values and confirmation message from the results page

8. **Response**: Returns the results as structured JSON

## Testing the Endpoint

### Using the Endpoint Management UI

1. Navigate to the Endpoints page in the application
2. Find "HTML Form Submission Sample" in the list
3. Click to open the endpoint editor
4. Use the Test Execution Panel to test with different parameters

### Manual Testing with cURL

```bash
# Test with valid credentials
curl -X POST http://localhost:3000/api/samples/form-submission \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "password": "testpass123"}'

# Test with missing username (should return 400)
curl -X POST http://localhost:3000/api/samples/form-submission \
  -H "Content-Type: application/json" \
  -d '{"password": "testpass123"}'

# Test with special characters
curl -X POST http://localhost:3000/api/samples/form-submission \
  -H "Content-Type: application/json" \
  -d '{"username": "user@test.com", "password": "p@$$w0rd!"}'
```

## Use Cases

This sample endpoint demonstrates several key concepts:

1. **Parameter Handling**: Shows how to accept and validate parameters from API consumers
2. **Playwright MCP Integration**: Demonstrates proper use of Playwright MCP browser tools
3. **Form Automation**: Provides a template for automating form submissions
4. **Error Handling**: Shows proper error handling and response formatting
5. **Response Structure**: Demonstrates consistent JSON response structure

## Customization

To create your own form automation endpoint based on this sample:

1. Copy the script structure from this endpoint
2. Modify the URL and form selectors for your target site
3. Adjust the parameter requirements as needed
4. Update the response structure to match your needs
5. Add any additional validation or processing logic

## Troubleshooting

### Common Issues

1. **Timeout Errors**: If the script times out, check that the target site is accessible and responsive
2. **Element Not Found**: Verify that the selectors match the current page structure
3. **Parameter Validation Failures**: Ensure parameters are properly formatted and meet requirements
4. **Network Errors**: Check internet connectivity and firewall settings

### Debug Tips

- Check execution logs in the database for detailed error information
- Use the Test Execution Panel in the UI for interactive testing
- Add console.log statements in the script for debugging
- Verify the endpoint is active in the database

## Security Considerations

- Parameters are validated before execution
- Script execution happens in a sandboxed environment
- Timeout limits prevent infinite execution
- Rate limiting prevents abuse (50 requests/minute per IP)
- No sensitive data is logged

## Related Documentation

- [Playwright MCP Documentation](https://playwright.dev/)
- [API Endpoint Management Guide](/docs/endpoints)
- [Script Development Best Practices](/docs/scripting)