# User Interface

## Main Views

1. **Endpoint List Page**
   - Table showing all endpoints
   - Columns: Name, Path, Method, Status, Actions
   - "Add Endpoint" button
   - Edit/Delete actions per row

2. **Endpoint Editor Page**
   - Form fields:
     - Endpoint Name
     - API Path
     - HTTP Method dropdown
     - Description (optional)
   - Monaco editor for JavaScript Playwright script
     - Syntax highlighting for JavaScript
     - IntelliSense for Playwright API
     - Error squiggles for syntax errors
   - Save/Cancel buttons
   - Test execution panel

3. **Execution Logs Page**
   - Table of recent executions
   - Filter by endpoint, status, date
   - View request/response details
