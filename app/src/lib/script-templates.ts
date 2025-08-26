export interface ScriptTemplate {
  id: string;
  name: string;
  description: string;
  code: string;
}

export const scriptTemplates: ScriptTemplate[] = [
  {
    id: 'basic-scraper',
    name: 'Basic Web Scraper',
    description: 'Extract data from a webpage',
    code: `// Basic Web Scraper
// This template shows how to navigate to a URL and extract data

async function execute(context) {
  const { page, request } = context;
  
  // Get URL from request parameters or use default
  const url = request.params.url || 'https://example.com';
  
  try {
    // Navigate to the page
    await page.goto(url, { waitUntil: 'networkidle' });
    
    // Wait for the page to be fully loaded
    await page.waitForLoadState('networkidle');
    
    // Extract data from the page
    const data = await page.evaluate(() => {
      // This code runs in the browser context
      return {
        title: document.title,
        url: window.location.href,
        // Add your custom extraction logic here
        // Example: Extract all h1 headings
        headings: Array.from(document.querySelectorAll('h1')).map(h => h.textContent),
        // Example: Extract meta description
        description: document.querySelector('meta[name="description"]')?.content || '',
      };
    });
    
    return {
      success: true,
      data
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

return execute(context);`,
  },
  {
    id: 'form-submission',
    name: 'Form Submission',
    description: 'Fill and submit a form on a webpage',
    code: `// Form Submission Template
// This template demonstrates how to fill and submit forms

async function execute(context) {
  const { page, request } = context;
  
  // Get form data from request
  const { url, formData } = request.body || {};
  
  if (!url || !formData) {
    return {
      success: false,
      error: 'URL and formData are required in request body'
    };
  }
  
  try {
    // Navigate to the form page
    await page.goto(url);
    
    // Fill form fields
    // Example: await page.fill('#username', formData.username);
    // Example: await page.fill('#password', formData.password);
    
    // You can also use more specific selectors
    // await page.fill('input[name="email"]', formData.email);
    // await page.selectOption('select#country', formData.country);
    // await page.check('input[type="checkbox"]#agree');
    
    // Submit the form
    // Option 1: Click submit button
    // await page.click('button[type="submit"]');
    
    // Option 2: Submit form directly
    // await page.evaluate(() => document.querySelector('form').submit());
    
    // Wait for navigation or response
    await page.waitForLoadState('networkidle');
    
    // Get result or confirmation
    const result = await page.evaluate(() => {
      // Extract confirmation message or result data
      return {
        success: true,
        message: document.querySelector('.success-message')?.textContent || 'Form submitted',
        // Add more data extraction as needed
      };
    });
    
    return result;
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

return execute(context);`,
  },
  {
    id: 'file-download',
    name: 'File Download',
    description: 'Download a file from a webpage',
    code: `// File Download Template
// This template shows how to download files

async function execute(context) {
  const { page, request } = context;
  
  // Get download URL from parameters
  const { url, downloadUrl } = request.params;
  
  if (!url) {
    return {
      success: false,
      error: 'URL parameter is required'
    };
  }
  
  try {
    // Navigate to the page
    await page.goto(url);
    
    // Set up download handling
    const downloadPromise = page.waitForEvent('download');
    
    // Trigger the download
    if (downloadUrl) {
      // Direct download link
      await page.goto(downloadUrl);
    } else {
      // Click a download button/link
      // Modify selector based on your needs
      await page.click('a[download], button:has-text("Download")');
    }
    
    // Wait for download to start
    const download = await downloadPromise;
    
    // Get download info
    const fileName = download.suggestedFilename();
    
    // Save the download to a buffer
    const buffer = await download.path().then(path => {
      // Read file content
      return require('fs').readFileSync(path);
    });
    
    // Return file data
    return {
      success: true,
      file: {
        buffer: buffer,
        filename: fileName,
        mimeType: 'application/octet-stream' // Adjust based on file type
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

return execute(context);`,
  },
  {
    id: 'api-chain',
    name: 'API Chain',
    description: 'Chain multiple API calls together',
    code: `// API Chain Template
// This template demonstrates chaining multiple API calls

async function execute(context) {
  const { page, request } = context;
  
  // Get configuration from request
  const { apis } = request.body || {};
  
  if (!apis || !Array.isArray(apis)) {
    return {
      success: false,
      error: 'APIs array is required in request body'
    };
  }
  
  const results = [];
  let previousResult = null;
  
  try {
    // Process each API in sequence
    for (const api of apis) {
      const { url, method = 'GET', headers = {}, body } = api;
      
      // Prepare request body - can use data from previous result
      let requestBody = body;
      if (previousResult && typeof body === 'object') {
        // Replace placeholders with previous result data
        requestBody = JSON.stringify(body).replace(
          /\\{\\{prev\\.(.*?)\\}\\}/g,
          (match, path) => {
            // Simple path resolution (you can make this more sophisticated)
            return path.split('.').reduce((obj, key) => obj?.[key], previousResult) || match;
          }
        );
        requestBody = JSON.parse(requestBody);
      }
      
      // Make API call using page.evaluate and fetch
      const response = await page.evaluate(async ({ url, method, headers, body }) => {
        const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers
          },
          body: body ? JSON.stringify(body) : undefined
        });
        
        const data = await res.json();
        return {
          status: res.status,
          data
        };
      }, { url, method, headers, body: requestBody });
      
      results.push({
        api: url,
        response: response
      });
      
      previousResult = response.data;
    }
    
    return {
      success: true,
      results,
      finalData: previousResult
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      partialResults: results
    };
  }
}

return execute(context);`,
  },
  {
    id: 'data-extraction',
    name: 'Data Extraction',
    description: 'Extract structured data from a webpage',
    code: `// Data Extraction Template
// This template shows advanced data extraction techniques

async function execute(context) {
  const { page, request } = context;
  
  // Get URL and selectors from request
  const { url, selectors = {} } = request.body || {};
  
  if (!url) {
    return {
      success: false,
      error: 'URL is required in request body'
    };
  }
  
  try {
    // Navigate to the page
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    
    // Wait for content to load
    if (selectors.waitFor) {
      await page.waitForSelector(selectors.waitFor);
    }
    
    // Extract data using custom selectors
    const data = await page.evaluate((selectors) => {
      const extractedData = {};
      
      // Single element extraction
      if (selectors.single) {
        for (const [key, selector] of Object.entries(selectors.single)) {
          const element = document.querySelector(selector);
          extractedData[key] = element ? element.textContent.trim() : null;
        }
      }
      
      // Multiple elements extraction
      if (selectors.multiple) {
        for (const [key, selector] of Object.entries(selectors.multiple)) {
          const elements = document.querySelectorAll(selector);
          extractedData[key] = Array.from(elements).map(el => el.textContent.trim());
        }
      }
      
      // Table extraction
      if (selectors.table) {
        const table = document.querySelector(selectors.table);
        if (table) {
          const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.textContent.trim());
          const rows = Array.from(table.querySelectorAll('tbody tr')).map(tr => {
            const cells = Array.from(tr.querySelectorAll('td'));
            const rowData = {};
            cells.forEach((cell, index) => {
              if (headers[index]) {
                rowData[headers[index]] = cell.textContent.trim();
              }
            });
            return rowData;
          });
          extractedData.tableData = rows;
        }
      }
      
      // Attribute extraction
      if (selectors.attributes) {
        for (const [key, config] of Object.entries(selectors.attributes)) {
          const element = document.querySelector(config.selector);
          if (element) {
            extractedData[key] = element.getAttribute(config.attribute);
          }
        }
      }
      
      return extractedData;
    }, selectors);
    
    // Take screenshot if requested
    if (request.params.screenshot) {
      const screenshot = await page.screenshot({ fullPage: true });
      return {
        success: true,
        data,
        screenshot: screenshot.toString('base64')
      };
    }
    
    return {
      success: true,
      data
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

return execute(context);`,
  },
];

export function getTemplateById(id: string): ScriptTemplate | undefined {
  return scriptTemplates.find(template => template.id === id);
}

export function getTemplateCode(id: string): string {
  const template = getTemplateById(id);
  return template ? template.code : '';
}