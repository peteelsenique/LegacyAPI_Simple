# Core Requirements

## 1. API Endpoint Management
Users can create, edit, and delete API endpoints through a simple web interface.

**Features:**
- Add new endpoints with unique paths (e.g., `/api/scrape-data`)
- Define HTTP method (GET, POST, PUT, DELETE)
- Set endpoint name and description
- View list of all endpoints
- Edit existing endpoint configurations
- Delete endpoints when no longer needed

## 2. Playwright Script Editor
Each endpoint has an associated Playwright script that defines its behavior.

**Features:**
- Monaco editor with JavaScript syntax highlighting
- IntelliSense/autocomplete for Playwright API
- Scripts receive request parameters as input
- Scripts can return JSON data or file downloads
- Scripts stored directly with endpoint configuration as plain JavaScript
- Basic syntax validation before saving

## 3. Headless Script Execution
When an endpoint is called, the system executes its Playwright script in the background.

**Features:**
- Headless browser execution (no UI)
- Pass request parameters to script
- Capture script output/results
- Return results as API response
- Handle both data scraping and file downloads
- Basic error handling and timeout (30 seconds default)
