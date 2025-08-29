# User Guide

Welcome to the Simple API Endpoint Manager! This guide will help you create and manage API endpoints backed by Playwright automation scripts.

## Table of Contents

1. [Getting Started](#getting-started)
2. [Creating Your First Endpoint](#creating-your-first-endpoint)
3. [Writing Playwright Scripts](#writing-playwright-scripts)
4. [Using Templates](#using-templates)
5. [Testing Endpoints](#testing-endpoints)
6. [Managing Endpoints](#managing-endpoints)
7. [Script Examples](#script-examples)
8. [Best Practices](#best-practices)
9. [Troubleshooting](#troubleshooting)

## Getting Started

### Accessing the Application

1. Open your web browser
2. Navigate to `http://localhost:3000` (or your deployed URL)
3. You'll see the main dashboard

### Dashboard Overview

The dashboard shows:
- **Endpoints List** - All your created endpoints
- **Quick Stats** - Total endpoints, executions today
- **Recent Executions** - Latest endpoint runs
- **Create New** - Button to create new endpoints

## Creating Your First Endpoint

### Step 1: Click "Create New Endpoint"

Navigate to the endpoint creation page by clicking the "Create New Endpoint" button.

### Step 2: Configure Basic Settings

1. **Endpoint Path**: Enter a unique path (e.g., `/api/get-weather`)
   - Must start with `/api/`
   - Use lowercase letters, numbers, and hyphens
   - Example: `/api/scrape-product-data`

2. **HTTP Method**: Select the appropriate method
   - GET: For retrieving data
   - POST: For sending data
   - PUT: For updating data
   - DELETE: For removing data

3. **Name**: Give your endpoint a descriptive name
   - Example: "Weather Data Scraper"

4. **Description**: Add details about what the endpoint does
   - Example: "Scrapes current weather data from weather.com"

### Step 3: Write Your Playwright Script

The script editor provides a Monaco Editor (same as VS Code) with:
- Syntax highlighting
- Auto-completion
- Error detection
- IntelliSense for Playwright API

Basic script structure:
```javascript
async function execute({ page, params, body }) {
  // Your automation code here
  await page.goto('https://example.com');
  
  // Extract data
  const data = await page.evaluate(() => {
    return document.querySelector('h1').innerText;
  });
  
  // Return response
  return {
    success: true,
    data: data
  };
}
```

### Step 4: Configure Advanced Settings

- **Timeout**: Set execution timeout (5-300 seconds)
- **Headers**: Add custom response headers
- **Rate Limiting**: Configure requests per minute
- **Active Status**: Enable/disable the endpoint

### Step 5: Save and Test

1. Click "Save Endpoint"
2. Use the "Test" button to run your endpoint
3. View the response in the test panel

## Writing Playwright Scripts

### Script Parameters

Your script receives these parameters:

```javascript
async function execute({ page, params, body, headers }) {
  // page: Playwright page object
  // params: URL query parameters (GET requests)
  // body: Request body (POST/PUT requests)
  // headers: Request headers
}
```

### Common Operations

#### Navigate to a URL
```javascript
await page.goto('https://example.com');
```

#### Fill a form
```javascript
await page.fill('#username', params.username);
await page.fill('#password', params.password);
await page.click('#submit-button');
```

#### Extract data
```javascript
const title = await page.textContent('h1');
const price = await page.textContent('.price');

return {
  title,
  price
};
```

#### Take a screenshot
```javascript
const screenshot = await page.screenshot();
return {
  type: 'image',
  data: screenshot.toString('base64')
};
```

#### Download a file
```javascript
const [download] = await Promise.all([
  page.waitForEvent('download'),
  page.click('#download-button')
]);

const buffer = await download.createReadStream();
return {
  type: 'file',
  filename: download.suggestedFilename(),
  data: buffer
};
```

## Using Templates

### Available Templates

Click "Use Template" when creating an endpoint to access:

1. **Web Scraper** - Extract data from websites
2. **Form Automation** - Fill and submit forms
3. **PDF Generator** - Convert web pages to PDF
4. **Screenshot Capture** - Take webpage screenshots
5. **Data Exporter** - Export data to Excel/CSV
6. **API Bridge** - Connect to systems without APIs

### Customizing Templates

1. Select a template
2. Modify the code for your needs
3. Update parameters and selectors
4. Test with your target website

## Testing Endpoints

### Using the Test Panel

1. Open an endpoint
2. Click "Test Endpoint"
3. Enter test parameters:
   - Query parameters (for GET)
   - Request body (for POST/PUT)
4. Click "Execute"
5. View response and logs

### Test Data Examples

#### GET Request
```
/api/weather?city=London&units=metric
```

#### POST Request
```json
{
  "username": "testuser",
  "password": "testpass",
  "action": "login"
}
```

### Viewing Execution Logs

- **Success/Failure Status**
- **Response Time**
- **Response Data**
- **Console Logs**
- **Error Messages**

## Managing Endpoints

### Editing Endpoints

1. Click on endpoint name in the list
2. Modify settings or script
3. Click "Save Changes"

### Enabling/Disabling

Toggle the "Active" switch to:
- Temporarily disable without deleting
- Prevent execution during maintenance
- Test changes safely

### Deleting Endpoints

1. Open endpoint editor
2. Click "Delete Endpoint"
3. Confirm deletion

**Warning**: Deletion is permanent and removes all execution logs.

### Organizing Endpoints

Use naming conventions:
- `/api/scraper/...` for scrapers
- `/api/export/...` for exporters
- `/api/automation/...` for automation tasks

## Script Examples

### Example 1: Product Price Tracker
```javascript
async function execute({ page, params }) {
  await page.goto(params.productUrl);
  
  const price = await page.textContent('.price-now');
  const title = await page.textContent('h1.product-title');
  const inStock = await page.isVisible('.in-stock');
  
  return {
    product: title,
    price: parseFloat(price.replace('$', '')),
    available: inStock,
    timestamp: new Date().toISOString()
  };
}
```

### Example 2: Login and Download Report
```javascript
async function execute({ page, params }) {
  // Login
  await page.goto('https://app.example.com/login');
  await page.fill('#email', params.email);
  await page.fill('#password', params.password);
  await page.click('#login-button');
  
  // Navigate to reports
  await page.waitForSelector('.dashboard');
  await page.click('a[href="/reports"]');
  
  // Download report
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#download-monthly-report')
  ]);
  
  const buffer = await download.createReadStream();
  return {
    type: 'file',
    filename: `report-${new Date().toISOString()}.pdf`,
    data: buffer
  };
}
```

### Example 3: Multi-page Data Collection
```javascript
async function execute({ page, params }) {
  const results = [];
  
  for (let i = 1; i <= params.pages; i++) {
    await page.goto(`https://example.com/products?page=${i}`);
    
    const products = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('.product')).map(el => ({
        name: el.querySelector('.name').innerText,
        price: el.querySelector('.price').innerText,
        link: el.querySelector('a').href
      }));
    });
    
    results.push(...products);
  }
  
  return {
    totalProducts: results.length,
    products: results
  };
}
```

## Best Practices

### 1. Error Handling
```javascript
try {
  await page.goto(params.url);
  // ... your code
} catch (error) {
  return {
    success: false,
    error: error.message
  };
}
```

### 2. Wait for Elements
```javascript
// Wait for element before interacting
await page.waitForSelector('#submit-button');
await page.click('#submit-button');
```

### 3. Use Timeouts
```javascript
// Set navigation timeout
await page.goto(params.url, { timeout: 10000 });

// Wait with timeout
await page.waitForSelector('.content', { timeout: 5000 });
```

### 4. Clean Data
```javascript
// Sanitize extracted data
const price = await page.textContent('.price');
const cleanPrice = price.trim().replace(/[^0-9.]/g, '');
```

### 5. Return Consistent Structure
```javascript
// Always return the same structure
return {
  success: true,
  data: {...},
  timestamp: new Date().toISOString()
};
```

## Troubleshooting

### Common Issues

#### "Timeout exceeded"
- Increase timeout in endpoint settings
- Add explicit waits for slow-loading pages
- Check if the website is accessible

#### "Element not found"
- Verify CSS selectors are correct
- Add `waitForSelector` before interacting
- Check if element is in an iframe

#### "Navigation failed"
- Verify URL is correct
- Check internet connectivity
- Ensure website isn't blocking automation

#### "Script syntax error"
- Check for typos in your code
- Ensure all brackets are closed
- Verify async/await usage

### Debug Tips

1. **Add Console Logs**
```javascript
console.log('Navigating to:', params.url);
await page.goto(params.url);
console.log('Page loaded successfully');
```

2. **Take Screenshots**
```javascript
await page.screenshot({ path: 'debug.png' });
```

3. **Use Try-Catch**
```javascript
try {
  // Your code
} catch (error) {
  console.error('Error:', error);
  throw error;
}
```

## Getting Help

- Check the [Script Examples](#script-examples) section
- Review [Playwright Documentation](https://playwright.dev)
- Contact support with:
  - Endpoint configuration
  - Error messages
  - Expected vs. actual behavior