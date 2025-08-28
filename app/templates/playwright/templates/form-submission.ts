import { Template } from '../types';

/**
 * Form Submission Template
 * Automates form filling and submission with dynamic field values
 */
export const formSubmissionTemplate: Template = {
  id: 'form-submission',
  name: 'Form Submission',
  description: 'Submit forms with dynamic field values and capture results',
  category: 'form',
  returnType: 'json',
  timeout: 30000,
  parameters: [
    {
      name: 'url',
      type: 'string',
      required: true,
      description: 'The URL of the page containing the form',
      validation: {
        pattern: '^https?://.+'
      }
    },
    {
      name: 'formData',
      type: 'object',
      required: true,
      description: 'Object with field names as keys and values to fill',
      default: {}
    },
    {
      name: 'submitSelector',
      type: 'string',
      required: false,
      description: 'CSS selector for the submit button',
      default: 'button[type="submit"], input[type="submit"], button:has-text("Submit")'
    },
    {
      name: 'formSelector',
      type: 'string',
      required: false,
      description: 'CSS selector for the form element (if multiple forms exist)',
      default: 'form'
    },
    {
      name: 'waitForNavigation',
      type: 'boolean',
      required: false,
      description: 'Wait for page navigation after submission',
      default: true
    },
    {
      name: 'successIndicator',
      type: 'string',
      required: false,
      description: 'CSS selector or text to verify successful submission',
      default: null
    },
    {
      name: 'timeout',
      type: 'number',
      required: false,
      description: 'Maximum time to wait for form submission',
      default: 30000,
      validation: {
        min: 1000,
        max: 120000
      }
    }
  ],
  script: `
// Form Submission Automation Script
async function submitForm(page) {
  const url = "{{url}}";
  const formData = {{formData}};
  const submitSelector = "{{submitSelector}}";
  const formSelector = "{{formSelector}}";
  const waitForNavigation = {{waitForNavigation}};
  const successIndicator = {{successIndicator}} ? "{{successIndicator}}" : null;
  const timeout = {{timeout}};

  try {
    // Navigate to the form page
    await page.goto(url, { waitUntil: 'networkidle' });

    // Wait for form to be visible
    await page.waitForSelector(formSelector, { timeout });

    // Fill form fields
    for (const [fieldName, value] of Object.entries(formData)) {
      // Try different selector strategies
      const selectors = [
        \`\${formSelector} [name="\${fieldName}"]\`,
        \`\${formSelector} #\${fieldName}\`,
        \`\${formSelector} [id="\${fieldName}"]\`,
        \`\${formSelector} [placeholder*="\${fieldName}" i]\`,
        \`\${formSelector} label:has-text("\${fieldName}") + input\`,
        \`\${formSelector} label:has-text("\${fieldName}") + select\`,
        \`\${formSelector} label:has-text("\${fieldName}") + textarea\`
      ];

      let filled = false;
      for (const selector of selectors) {
        try {
          const element = await page.$(selector);
          if (element) {
            const tagName = await element.evaluate(el => el.tagName.toLowerCase());
            const type = await element.evaluate(el => el.type);

            if (tagName === 'select') {
              await page.selectOption(selector, value);
            } else if (type === 'checkbox' || type === 'radio') {
              if (value === true || value === 'true' || value === '1') {
                await page.check(selector);
              }
            } else {
              await page.fill(selector, String(value));
            }
            
            filled = true;
            break;
          }
        } catch (e) {
          // Try next selector
        }
      }

      if (!filled) {
        console.warn(\`Could not find field: \${fieldName}\`);
      }
    }

    // Prepare for submission
    const navigationPromise = waitForNavigation 
      ? page.waitForNavigation({ timeout, waitUntil: 'networkidle' })
      : Promise.resolve();

    // Submit the form
    await page.click(submitSelector);

    // Wait for navigation if configured
    if (waitForNavigation) {
      await navigationPromise;
    } else {
      // Wait a bit for any inline validation or AJAX
      await page.waitForTimeout(2000);
    }

    // Check for success indicator if provided
    let success = true;
    let message = 'Form submitted successfully';
    
    if (successIndicator) {
      try {
        // Try as selector first
        await page.waitForSelector(successIndicator, { timeout: 5000 });
      } catch (e) {
        // Try as text content
        const textFound = await page.locator(\`text=\${successIndicator}\`).count() > 0;
        if (!textFound) {
          success = false;
          message = 'Success indicator not found after submission';
        }
      }
    }

    // Extract result data
    const currentUrl = page.url();
    const pageTitle = await page.title();
    
    // Try to extract any result message or data
    let resultData = {};
    try {
      // Look for common result elements
      const resultSelectors = [
        '.alert-success', '.success-message', '.result', 
        '[role="alert"]', '.notification', '.message'
      ];
      
      for (const selector of resultSelectors) {
        const element = await page.$(selector);
        if (element) {
          const text = await element.textContent();
          if (text) {
            resultData.message = text.trim();
            break;
          }
        }
      }
    } catch (e) {
      // No result message found
    }

    return {
      success,
      data: {
        submitted: true,
        message,
        currentUrl,
        pageTitle,
        formData: formData,
        resultData,
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return {
      success: false,
      error: {
        message: \`Form submission failed: \${error.message}\`,
        code: 'FORM_SUBMISSION_ERROR'
      }
    };
  }
}

// Execute the form submission
return await submitForm(page);
`,
  documentation: `
## Form Submission Template

This template automates form filling and submission. It handles:
- Dynamic field detection by name, ID, or label
- Different input types (text, select, checkbox, radio)
- Form submission and navigation
- Success verification
- Result data extraction

### Parameters

- **url** (required): The page containing the form
- **formData** (required): Object with field names and values
- **submitSelector**: Submit button selector
- **formSelector**: Specific form selector if multiple forms
- **waitForNavigation**: Whether to wait for page change
- **successIndicator**: Element or text indicating success
- **timeout**: Maximum wait time

### Example Usage

\`\`\`javascript
{
  "url": "https://example.com/contact",
  "formData": {
    "name": "John Doe",
    "email": "john@example.com",
    "message": "Test message",
    "subscribe": true
  },
  "submitSelector": "button[type='submit']",
  "successIndicator": "Thank you for your submission"
}
\`\`\`

### Best Practices

1. Use specific field names matching the form
2. Test with different input types
3. Provide success indicators for verification
4. Handle both AJAX and traditional form submissions
5. Validate data before submission
`,
  examples: [
    {
      title: 'Simple contact form',
      description: 'Submit a basic contact form',
      parameters: {
        url: 'https://example.com/contact',
        formData: {
          name: 'Test User',
          email: 'test@example.com',
          message: 'This is a test message'
        },
        submitSelector: '#submit-button'
      }
    },
    {
      title: 'Registration form with validation',
      description: 'Submit a registration form and verify success',
      parameters: {
        url: 'https://example.com/register',
        formData: {
          username: 'testuser123',
          email: 'test@example.com',
          password: 'SecurePass123!',
          confirmPassword: 'SecurePass123!',
          agreeToTerms: true
        },
        successIndicator: 'Registration successful',
        waitForNavigation: true
      }
    },
    {
      title: 'Search form',
      description: 'Submit a search form without navigation',
      parameters: {
        url: 'https://example.com/search',
        formData: {
          query: 'test search',
          category: 'all'
        },
        waitForNavigation: false,
        formSelector: '#search-form'
      }
    }
  ]
};