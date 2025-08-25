# Example Playwright Script

```javascript
// Plain JavaScript - stored and executed as-is
async function handleRequest({ page, request }) {
  // Get parameters from the API request
  const { url, selector } = request.params;
  
  // Navigate to the target URL
  await page.goto(url);
  
  // Wait for and extract data
  await page.waitForSelector(selector);
  const data = await page.$eval(selector, el => el.textContent);
  
  // Return scraped data as JSON
  return {
    success: true,
    data: data,
    timestamp: new Date().toISOString()
  };
}
```
