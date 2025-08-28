/**
 * HTML Form Submission Sample Endpoint
 * Demonstrates form automation with parameterized inputs using Playwright MCP
 * 
 * This script navigates to a test site, fills a form with provided parameters,
 * submits it, and returns the results as structured JSON.
 */

async function handleRequest(context) {
  // Extract parameters from the request
  const { username, password } = context.params;
  
  // Validate required parameters
  if (!username || !password) {
    return {
      status: 400,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: 'Missing required parameters: username, password',
        statusCode: 400,
        timestamp: new Date().toISOString()
      })
    };
  }
  
  try {
    // Log the start of execution
    context.console.log('Starting form submission automation');
    context.console.log(`Parameters received - Username: ${username}`);
    
    // Navigate to the test site main page
    await context.mcp.playwright.browser_navigate({
      url: 'https://testpages.eviltester.com/styled/index.html'
    });
    
    // Wait for the page to load
    await context.mcp.playwright.browser_wait_for({
      time: 2
    });
    
    // Take a snapshot to find the HTML Form Example link
    const snapshot = await context.mcp.playwright.browser_snapshot();
    
    // Find and click the HTML Form Example link
    const formLink = snapshot.find(element => 
      element.role === 'link' && 
      element.name && 
      element.name.includes('HTML Form Example')
    );
    
    if (!formLink) {
      throw new Error('Could not find HTML Form Example link');
    }
    
    context.console.log('Clicking HTML Form Example link');
    await context.mcp.playwright.browser_click({
      element: 'HTML Form Example link',
      ref: formLink.ref
    });
    
    // Wait for form page to load
    await context.mcp.playwright.browser_wait_for({
      time: 2
    });
    
    // Fill the form using browser_fill_form
    context.console.log('Filling form fields');
    await context.mcp.playwright.browser_fill_form({
      fields: [
        {
          name: 'Username field',
          type: 'textbox',
          ref: 'input[name="username"]',
          value: username
        },
        {
          name: 'Password field', 
          type: 'textbox',
          ref: 'input[name="password"]',
          value: password
        }
      ]
    });
    
    // Submit the form
    context.console.log('Submitting form');
    await context.mcp.playwright.browser_click({
      element: 'Submit button',
      ref: 'input[type="submit"][value="submit"]'
    });
    
    // Wait for results page
    await context.mcp.playwright.browser_wait_for({
      text: 'Processed Form Details'
    });
    
    // Extract the results using browser_evaluate
    context.console.log('Extracting form submission results');
    const results = await context.mcp.playwright.browser_evaluate({
      function: `() => {
        const valueElements = document.querySelectorAll('.values li');
        const values = {};
        
        valueElements.forEach(el => {
          const text = el.textContent;
          const [key, value] = text.split(':').map(s => s.trim());
          if (key && value) {
            values[key.toLowerCase()] = value;
          }
        });
        
        return {
          submittedValues: values,
          pageTitle: document.title,
          successMessage: document.querySelector('h1')?.textContent || 'Form Processed'
        };
      }`
    });
    
    context.console.log('Form submission successful');
    
    // Return successful response
    return {
      status: 200,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: true,
        data: {
          submittedValues: results.submittedValues || { username, password },
          pageTitle: results.pageTitle || 'Processed Form Details',
          successMessage: results.successMessage || 'Processed Form Details'
        },
        timestamp: new Date().toISOString()
      })
    };
    
  } catch (error) {
    // Log the error
    context.console.error(`Form submission failed: ${error.message}`);
    
    // Return error response
    return {
      status: 500,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: `Script execution failed: ${error.message}`,
        statusCode: 500,
        timestamp: new Date().toISOString()
      })
    };
  } finally {
    // Ensure browser is closed if using direct browser instance
    if (context.browser) {
      try {
        await context.mcp.playwright.browser_close();
      } catch (e) {
        context.console.log('Browser already closed or not available');
      }
    }
  }
}

// Export the handler function
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { handleRequest };
}