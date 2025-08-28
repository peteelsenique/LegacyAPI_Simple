import { Template } from '../types';

/**
 * Navigation Workflow Template
 * Automates multi-step navigation and interactions
 */
export const navigationWorkflowTemplate: Template = {
  id: 'navigation-workflow',
  name: 'Multi-Page Navigation',
  description: 'Navigate through multiple pages with configurable actions at each step',
  category: 'navigation',
  returnType: 'json',
  timeout: 60000,
  parameters: [
    {
      name: 'startUrl',
      type: 'string',
      required: true,
      description: 'The starting URL for the workflow',
      validation: {
        pattern: '^https?://.+'
      }
    },
    {
      name: 'steps',
      type: 'array',
      required: true,
      description: 'Array of navigation steps with actions',
      default: []
    },
    {
      name: 'collectData',
      type: 'boolean',
      required: false,
      description: 'Collect data at each step',
      default: true
    },
    {
      name: 'screenshotSteps',
      type: 'boolean',
      required: false,
      description: 'Take screenshots at each step',
      default: false
    },
    {
      name: 'timeout',
      type: 'number',
      required: false,
      description: 'Maximum time for entire workflow in milliseconds',
      default: 60000,
      validation: {
        min: 5000,
        max: 300000
      }
    }
  ],
  script: `
// Navigation Workflow Automation Script
async function executeWorkflow(page) {
  const startUrl = "{{startUrl}}";
  const steps = {{steps}};
  const collectData = {{collectData}};
  const screenshotSteps = {{screenshotSteps}};
  const timeout = {{timeout}};

  const results = {
    steps: [],
    data: {},
    screenshots: [],
    success: true,
    completedSteps: 0
  };

  try {
    // Set overall timeout
    page.setDefaultTimeout(timeout);

    // Navigate to starting URL
    await page.goto(startUrl, { waitUntil: 'networkidle' });

    // Execute each step
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const stepResult = {
        index: i,
        name: step.name || \`Step \${i + 1}\`,
        action: step.action,
        success: false,
        data: null,
        error: null
      };

      try {
        // Execute action based on type
        switch (step.action) {
          case 'click':
            await page.click(step.selector);
            stepResult.success = true;
            break;

          case 'fill':
            await page.fill(step.selector, step.value);
            stepResult.success = true;
            break;

          case 'select':
            await page.selectOption(step.selector, step.value);
            stepResult.success = true;
            break;

          case 'navigate':
            await page.goto(step.url, { waitUntil: 'networkidle' });
            stepResult.success = true;
            break;

          case 'wait':
            if (step.selector) {
              await page.waitForSelector(step.selector, { 
                timeout: step.timeout || 5000 
              });
            } else if (step.duration) {
              await page.waitForTimeout(step.duration);
            }
            stepResult.success = true;
            break;

          case 'hover':
            await page.hover(step.selector);
            stepResult.success = true;
            break;

          case 'press':
            await page.press(step.selector || 'body', step.key);
            stepResult.success = true;
            break;

          case 'extract':
            const extractedData = await page.evaluate((sel) => {
              const element = document.querySelector(sel);
              if (!element) return null;
              
              return {
                text: element.textContent?.trim(),
                value: element.value,
                href: element.href,
                src: element.src,
                innerHTML: element.innerHTML
              };
            }, step.selector);
            
            stepResult.data = extractedData;
            stepResult.success = true;
            
            if (step.saveAs && extractedData) {
              results.data[step.saveAs] = extractedData.text || extractedData.value;
            }
            break;

          case 'extractAll':
            const allData = await page.evaluate((sel) => {
              const elements = document.querySelectorAll(sel);
              return Array.from(elements).map(el => ({
                text: el.textContent?.trim(),
                value: el.value,
                href: el.href,
                src: el.src
              }));
            }, step.selector);
            
            stepResult.data = allData;
            stepResult.success = true;
            
            if (step.saveAs) {
              results.data[step.saveAs] = allData;
            }
            break;

          case 'waitForNavigation':
            await page.waitForNavigation({ waitUntil: 'networkidle' });
            stepResult.success = true;
            break;

          case 'scrollTo':
            await page.evaluate((sel) => {
              const element = sel ? document.querySelector(sel) : null;
              if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
              } else {
                window.scrollTo(0, document.body.scrollHeight);
              }
            }, step.selector);
            stepResult.success = true;
            break;

          case 'evaluate':
            const evalResult = await page.evaluate(step.script);
            stepResult.data = evalResult;
            stepResult.success = true;
            
            if (step.saveAs) {
              results.data[step.saveAs] = evalResult;
            }
            break;

          default:
            throw new Error(\`Unknown action: \${step.action}\`);
        }

        // Wait after action if specified
        if (step.waitAfter) {
          await page.waitForTimeout(step.waitAfter);
        }

        // Collect page data if enabled
        if (collectData && step.collectPageData) {
          stepResult.pageData = {
            url: page.url(),
            title: await page.title()
          };
        }

        // Take screenshot if enabled
        if (screenshotSteps) {
          const screenshot = await page.screenshot({ 
            encoding: 'base64',
            fullPage: step.fullPageScreenshot || false
          });
          results.screenshots.push({
            step: i,
            name: stepResult.name,
            image: screenshot
          });
        }

        results.completedSteps++;
      } catch (error) {
        stepResult.success = false;
        stepResult.error = error.message;
        
        if (step.continueOnError) {
          console.warn(\`Step \${i} failed but continuing: \${error.message}\`);
        } else {
          throw error;
        }
      }

      results.steps.push(stepResult);
    }

    // Collect final page data
    if (collectData) {
      results.finalPage = {
        url: page.url(),
        title: await page.title(),
        timestamp: new Date().toISOString()
      };
    }

    return {
      success: true,
      data: results
    };
  } catch (error) {
    return {
      success: false,
      data: results,
      error: {
        message: \`Workflow failed at step \${results.completedSteps}: \${error.message}\`,
        code: 'WORKFLOW_ERROR'
      }
    };
  }
}

// Execute the workflow
return await executeWorkflow(page);
`,
  documentation: `
## Navigation Workflow Template

This template automates complex multi-step navigation workflows. It handles:
- Sequential step execution
- Various action types (click, fill, navigate, extract)
- Data collection at each step
- Error handling with optional continuation
- Screenshot capture
- Custom JavaScript evaluation

### Parameters

- **startUrl** (required): Starting point for the workflow
- **steps** (required): Array of step objects defining the workflow
- **collectData**: Whether to collect data at each step
- **screenshotSteps**: Take screenshots at each step
- **timeout**: Maximum time for entire workflow

### Step Object Structure

\`\`\`javascript
{
  "name": "Step name",
  "action": "click|fill|navigate|wait|extract|...",
  "selector": "CSS selector",
  "value": "Value for fill/select actions",
  "url": "URL for navigate action",
  "waitAfter": 1000,
  "continueOnError": false,
  "saveAs": "variableName"
}
\`\`\`

### Available Actions

- **click**: Click an element
- **fill**: Fill an input field
- **select**: Select dropdown option
- **navigate**: Go to a URL
- **wait**: Wait for selector or duration
- **hover**: Hover over element
- **press**: Press keyboard key
- **extract**: Extract data from element
- **extractAll**: Extract data from multiple elements
- **scrollTo**: Scroll to element or position
- **evaluate**: Run custom JavaScript

### Example Usage

\`\`\`javascript
{
  "startUrl": "https://example.com",
  "steps": [
    {
      "name": "Click login",
      "action": "click",
      "selector": "a[href='/login']"
    },
    {
      "name": "Fill credentials",
      "action": "fill",
      "selector": "#username",
      "value": "testuser"
    },
    {
      "name": "Submit form",
      "action": "click",
      "selector": "button[type='submit']"
    },
    {
      "name": "Extract welcome message",
      "action": "extract",
      "selector": ".welcome-message",
      "saveAs": "welcomeText"
    }
  ]
}
\`\`\`

### Best Practices

1. Use descriptive step names for debugging
2. Add waitAfter for dynamic content
3. Use continueOnError for non-critical steps
4. Save extracted data with meaningful names
5. Test workflow steps individually first
`,
  examples: [
    {
      title: 'Login and navigate workflow',
      description: 'Login to a site and navigate to dashboard',
      parameters: {
        startUrl: 'https://example.com',
        steps: [
          { action: 'click', selector: '.login-button' },
          { action: 'fill', selector: '#email', value: 'user@example.com' },
          { action: 'fill', selector: '#password', value: 'password' },
          { action: 'click', selector: 'button[type="submit"]' },
          { action: 'wait', selector: '.dashboard' },
          { action: 'extract', selector: '.user-name', saveAs: 'userName' }
        ]
      }
    },
    {
      title: 'Product search and extract',
      description: 'Search for products and extract results',
      parameters: {
        startUrl: 'https://shop.example.com',
        steps: [
          { action: 'fill', selector: '#search-box', value: 'laptop' },
          { action: 'press', selector: '#search-box', key: 'Enter' },
          { action: 'wait', selector: '.results' },
          { action: 'extractAll', selector: '.product-title', saveAs: 'products' },
          { action: 'extractAll', selector: '.product-price', saveAs: 'prices' }
        ],
        collectData: true
      }
    },
    {
      title: 'Multi-page form workflow',
      description: 'Complete a multi-page form',
      parameters: {
        startUrl: 'https://form.example.com/step1',
        steps: [
          { action: 'fill', selector: '#name', value: 'John Doe' },
          { action: 'click', selector: '.next-button' },
          { action: 'wait', selector: '#email' },
          { action: 'fill', selector: '#email', value: 'john@example.com' },
          { action: 'click', selector: '.next-button' },
          { action: 'wait', selector: '#confirm' },
          { action: 'click', selector: '#confirm' },
          { action: 'click', selector: '.submit-button' },
          { action: 'wait', selector: '.success-message' },
          { action: 'extract', selector: '.confirmation-number', saveAs: 'confirmationNumber' }
        ]
      }
    }
  ]
};