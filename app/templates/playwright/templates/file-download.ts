import { Template } from '../types';

/**
 * File Download Automation Template
 * Automates file downloads from web pages using Playwright
 */
export const fileDownloadTemplate: Template = {
  id: 'file-download',
  name: 'File Download Automation',
  description: 'Automate file downloads from web pages with configurable selectors and wait conditions',
  category: 'file-download',
  returnType: 'file',
  timeout: 30000,
  parameters: [
    {
      name: 'url',
      type: 'string',
      required: true,
      description: 'The URL of the page containing the download link',
      validation: {
        pattern: '^https?://.+'
      }
    },
    {
      name: 'linkSelector',
      type: 'string',
      required: false,
      description: 'CSS selector for a link to click before download (optional)',
      default: null
    },
    {
      name: 'downloadSelector',
      type: 'string',
      required: true,
      description: 'CSS selector for the download button/link',
      default: '[download], a[href$=".pdf"], a[href$=".xlsx"], a[href$=".csv"]'
    },
    {
      name: 'waitForSelector',
      type: 'string',
      required: false,
      description: 'Wait for this selector to appear before attempting download',
      default: null
    },
    {
      name: 'timeout',
      type: 'number',
      required: false,
      description: 'Maximum time to wait for download in milliseconds',
      default: 30000,
      validation: {
        min: 1000,
        max: 120000
      }
    }
  ],
  script: `
// File Download Automation Script
async function downloadFile(page) {
  const url = "{{url}}";
  const linkSelector = {{linkSelector}} ? "{{linkSelector}}" : null;
  const downloadSelector = "{{downloadSelector}}";
  const waitForSelector = {{waitForSelector}} ? "{{waitForSelector}}" : null;
  const timeout = {{timeout}};

  try {
    // Navigate to the target page
    await page.goto(url, { waitUntil: 'networkidle' });

    // Wait for optional selector if provided
    if (waitForSelector) {
      await page.waitForSelector(waitForSelector, { timeout });
    }

    // Click intermediate link if provided
    if (linkSelector) {
      await page.click(linkSelector);
      await page.waitForTimeout(1000); // Brief wait after navigation
    }

    // Set up download handling
    const downloadPromise = page.waitForEvent('download', { timeout });

    // Trigger the download
    await page.click(downloadSelector);

    // Wait for download to start
    const download = await downloadPromise;

    // Wait for download to complete
    const path = await download.path();
    if (!path) {
      throw new Error('Download failed - no file path available');
    }

    // Get download details
    const suggestedFilename = download.suggestedFilename();
    
    // Read the downloaded file
    const fs = require('fs').promises;
    const fileContent = await fs.readFile(path);

    // Clean up the temporary file
    await fs.unlink(path);

    return {
      success: true,
      data: {
        filename: suggestedFilename,
        content: fileContent.toString('base64'),
        size: fileContent.length,
        downloadedAt: new Date().toISOString()
      }
    };
  } catch (error) {
    return {
      success: false,
      error: {
        message: \`Download failed: \${error.message}\`,
        code: 'DOWNLOAD_ERROR'
      }
    };
  }
}

// Execute the download
return await downloadFile(page);
`,
  documentation: `
## File Download Template

This template automates file downloads from web pages. It handles:
- Navigation to download pages
- Clicking intermediate links
- Waiting for elements to load
- Download event handling
- File content retrieval

### Parameters

- **url** (required): The page containing the download
- **linkSelector**: Optional intermediate link to click
- **downloadSelector**: The download trigger element
- **waitForSelector**: Wait for this element before proceeding
- **timeout**: Maximum wait time for download

### Example Usage

\`\`\`javascript
{
  "url": "https://example.com/downloads",
  "downloadSelector": "a.download-button",
  "timeout": 60000
}
\`\`\`

### Best Practices

1. Always specify a reasonable timeout
2. Use specific selectors to avoid ambiguity
3. Test with different file types
4. Handle download failures gracefully
5. Consider file size limitations
`,
  examples: [
    {
      title: 'Download PDF from direct link',
      description: 'Download a PDF file from a direct download link',
      parameters: {
        url: 'https://example.com/documents',
        downloadSelector: 'a[href$=".pdf"]',
        timeout: 30000
      }
    },
    {
      title: 'Download after navigation',
      description: 'Navigate to downloads section then download',
      parameters: {
        url: 'https://example.com',
        linkSelector: 'a[href="/downloads"]',
        downloadSelector: 'button.download-file',
        waitForSelector: '.downloads-list',
        timeout: 45000
      }
    },
    {
      title: 'Download Excel file',
      description: 'Download an Excel file with specific button',
      parameters: {
        url: 'https://example.com/reports',
        downloadSelector: '#export-excel-button',
        timeout: 60000
      }
    }
  ]
};