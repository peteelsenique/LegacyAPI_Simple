/**
 * Example scripts for file download functionality
 * These scripts can be used in endpoints to download files
 */

// Example 1: Simple file download from URL
async function downloadFile(context) {
  const { page, utils } = context;
  const { params } = context.request;
  
  // Navigate to download URL
  const fileUrl = params.url || 'https://example.com/document.pdf';
  const result = await utils.download(fileUrl);
  
  if (result) {
    return {
      success: true,
      file: {
        buffer: result.buffer,
        filename: result.filename,
        mimeType: result.mimeType
      }
    };
  }
  
  return {
    success: false,
    error: 'Failed to download file'
  };
}

// Example 2: Download with progress tracking
async function downloadWithProgress(context) {
  const { page, utils } = context;
  const { params } = context.request;
  
  // Start download
  const fileUrl = params.url;
  const downloadPromise = utils.download(fileUrl, { waitForDownload: true });
  
  // Poll progress
  let lastProgress = null;
  const progressInterval = setInterval(() => {
    const progress = utils.getDownloadProgress();
    if (progress.state !== lastProgress?.state) {
      utils.log(`Download state: ${progress.state}`);
      if (progress.percentage) {
        utils.log(`Progress: ${progress.percentage}%`);
      }
      lastProgress = progress;
    }
  }, 500);
  
  try {
    const result = await downloadPromise;
    clearInterval(progressInterval);
    
    if (result) {
      return {
        success: true,
        file: {
          buffer: result.buffer,
          filename: result.filename,
          mimeType: result.mimeType
        }
      };
    }
  } catch (error) {
    clearInterval(progressInterval);
    throw error;
  }
}

// Example 3: Generate and download CSV
async function generateCSV(context) {
  const { page, utils } = context;
  const { params } = context.request;
  
  // Navigate to data source
  await page.goto(params.dataUrl || 'https://example.com/data');
  
  // Extract data from page
  const data = await page.evaluate(() => {
    // Example: extract table data
    const rows = [];
    document.querySelectorAll('table tr').forEach(tr => {
      const cells = [];
      tr.querySelectorAll('td, th').forEach(cell => {
        cells.push(cell.textContent.trim());
      });
      if (cells.length > 0) {
        rows.push(cells);
      }
    });
    return rows;
  });
  
  // Convert to CSV
  const csvContent = data.map(row => row.join(',')).join('\n');
  const csvBuffer = Buffer.from(csvContent, 'utf-8');
  
  return {
    success: true,
    file: {
      buffer: csvBuffer,
      filename: 'data-export.csv',
      mimeType: 'text/csv'
    }
  };
}

// Example 4: Screenshot as download
async function captureScreenshot(context) {
  const { page, utils } = context;
  const { params } = context.request;
  
  // Navigate to target page
  await page.goto(params.url || 'https://example.com');
  
  // Wait for content to load
  await page.waitForLoadState('networkidle');
  
  // Take screenshot
  const screenshotBuffer = await page.screenshot({
    fullPage: params.fullPage || false,
    type: 'png'
  });
  
  return {
    success: true,
    file: {
      buffer: screenshotBuffer,
      filename: `screenshot-${Date.now()}.png`,
      mimeType: 'image/png'
    }
  };
}

// Example 5: Download with authentication
async function downloadProtectedFile(context) {
  const { page, utils } = context;
  const { params } = context.request;
  
  // Login first
  await page.goto(params.loginUrl);
  await page.fill('#username', params.username);
  await page.fill('#password', params.password);
  await page.click('button[type="submit"]');
  
  // Wait for authentication
  await page.waitForURL(url => !url.includes('login'));
  
  // Now download protected file
  const result = await utils.download(params.fileUrl);
  
  if (result) {
    return {
      success: true,
      file: {
        buffer: result.buffer,
        filename: result.filename,
        mimeType: result.mimeType
      }
    };
  }
  
  return {
    success: false,
    error: 'Failed to download protected file'
  };
}

// Export examples for reference
module.exports = {
  downloadFile,
  downloadWithProgress,
  generateCSV,
  captureScreenshot,
  downloadProtectedFile
};