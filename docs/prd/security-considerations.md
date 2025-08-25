# Security Considerations

## Script Execution Safety
- Scripts run in isolated VM context (vm2 or similar)
- No access to file system or Node.js internals
- Limited to Playwright page object and request data
- Timeout enforcement (30 seconds default)
- Memory limits to prevent resource exhaustion

## Internal Use Only
- Application designed for internal network deployment
- No authentication required (trusted environment)
- Consider adding basic auth for production if exposed
- Log all executions for audit trail
- Sanitize error messages before returning to client
