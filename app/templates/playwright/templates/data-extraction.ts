import { Template } from '../types';

/**
 * Data Extraction Template
 * Extract structured data from web pages using selectors
 */
export const dataExtractionTemplate: Template = {
  id: 'data-extraction',
  name: 'Data Extraction',
  description: 'Extract structured data from web pages using CSS selectors',
  category: 'data-extraction',
  returnType: 'json',
  timeout: 30000,
  parameters: [
    {
      name: 'url',
      type: 'string',
      required: true,
      description: 'The URL of the page to extract data from',
      validation: {
        pattern: '^https?://.+'
      }
    },
    {
      name: 'selectors',
      type: 'object',
      required: true,
      description: 'Object mapping data keys to CSS selectors',
      default: {}
    },
    {
      name: 'waitForSelector',
      type: 'string',
      required: false,
      description: 'Wait for this selector before extraction',
      default: null
    },
    {
      name: 'pagination',
      type: 'object',
      required: false,
      description: 'Pagination configuration for multi-page extraction',
      default: null
    },
    {
      name: 'transform',
      type: 'object',
      required: false,
      description: 'Data transformation rules',
      default: null
    },
    {
      name: 'timeout',
      type: 'number',
      required: false,
      description: 'Maximum time to wait for page load',
      default: 30000,
      validation: {
        min: 1000,
        max: 120000
      }
    }
  ],
  script: `
// Data Extraction Automation Script
async function extractData(page) {
  const url = "{{url}}";
  const selectors = {{selectors}};
  const waitForSelector = {{waitForSelector}} ? "{{waitForSelector}}" : null;
  const pagination = {{pagination}};
  const transform = {{transform}};
  const timeout = {{timeout}};

  const allResults = [];
  let currentPage = 1;
  let hasNextPage = true;

  try {
    // Navigate to the target page
    await page.goto(url, { waitUntil: 'networkidle', timeout });

    // Wait for content to load
    if (waitForSelector) {
      await page.waitForSelector(waitForSelector, { timeout });
    }

    while (hasNextPage) {
      // Extract data from current page
      const pageData = await page.evaluate((sels, trans) => {
        const result = {};
        
        // Helper function to extract text content
        const getTextContent = (element) => {
          if (!element) return null;
          return element.textContent?.trim() || null;
        };

        // Helper function to extract attribute
        const getAttribute = (element, attr) => {
          if (!element) return null;
          return element.getAttribute(attr);
        };

        // Process each selector
        for (const [key, selector] of Object.entries(sels)) {
          if (typeof selector === 'string') {
            // Simple selector - single element
            if (selector.includes('[]')) {
              // Multiple elements
              const cleanSelector = selector.replace('[]', '');
              const elements = document.querySelectorAll(cleanSelector);
              result[key] = Array.from(elements).map(el => getTextContent(el));
            } else {
              // Single element
              const element = document.querySelector(selector);
              result[key] = getTextContent(element);
            }
          } else if (typeof selector === 'object') {
            // Complex selector with options
            const { selector: sel, attribute, multiple, extract } = selector;
            
            if (multiple) {
              const elements = document.querySelectorAll(sel);
              result[key] = Array.from(elements).map(el => {
                if (attribute) {
                  return getAttribute(el, attribute);
                } else if (extract === 'html') {
                  return el.innerHTML;
                } else if (extract === 'href') {
                  return el.href;
                } else if (extract === 'src') {
                  return el.src;
                } else {
                  return getTextContent(el);
                }
              });
            } else {
              const element = document.querySelector(sel);
              if (element) {
                if (attribute) {
                  result[key] = getAttribute(element, attribute);
                } else if (extract === 'html') {
                  result[key] = element.innerHTML;
                } else if (extract === 'href') {
                  result[key] = element.href;
                } else if (extract === 'src') {
                  result[key] = element.src;
                } else {
                  result[key] = getTextContent(element);
                }
              } else {
                result[key] = null;
              }
            }
          }
        }

        // Apply transformations if specified
        if (trans) {
          for (const [key, rules] of Object.entries(trans)) {
            if (result[key] !== null && result[key] !== undefined) {
              const value = result[key];
              
              if (rules.trim && typeof value === 'string') {
                result[key] = value.trim();
              }
              
              if (rules.lowercase && typeof value === 'string') {
                result[key] = value.toLowerCase();
              }
              
              if (rules.uppercase && typeof value === 'string') {
                result[key] = value.toUpperCase();
              }
              
              if (rules.replace && typeof value === 'string') {
                const [pattern, replacement] = rules.replace;
                result[key] = value.replace(new RegExp(pattern, 'g'), replacement);
              }
              
              if (rules.parseNumber && typeof value === 'string') {
                result[key] = parseFloat(value.replace(/[^0-9.-]/g, ''));
              }
              
              if (rules.parseDate && typeof value === 'string') {
                result[key] = new Date(value).toISOString();
              }
              
              if (rules.split && typeof value === 'string') {
                result[key] = value.split(rules.split);
              }
              
              if (rules.join && Array.isArray(value)) {
                result[key] = value.join(rules.join);
              }
            }
          }
        }

        return result;
      }, selectors, transform);

      allResults.push(pageData);

      // Handle pagination if configured
      if (pagination && pagination.enabled) {
        const nextButtonSelector = pagination.nextButtonSelector || 'a:has-text("Next"), button:has-text("Next")';
        const maxPages = pagination.maxPages || 10;

        if (currentPage >= maxPages) {
          hasNextPage = false;
        } else {
          try {
            // Check if next button exists and is enabled
            const nextButton = await page.$(nextButtonSelector);
            if (nextButton) {
              const isDisabled = await nextButton.evaluate(el => 
                el.disabled || el.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true'
              );
              
              if (!isDisabled) {
                await nextButton.click();
                await page.waitForTimeout(pagination.waitAfterClick || 2000);
                
                if (pagination.waitForNewContent) {
                  await page.waitForSelector(pagination.waitForNewContent, { timeout: 5000 });
                }
                
                currentPage++;
              } else {
                hasNextPage = false;
              }
            } else {
              hasNextPage = false;
            }
          } catch (e) {
            hasNextPage = false;
          }
        }
      } else {
        hasNextPage = false;
      }
    }

    // Flatten results if only one page
    const finalResults = pagination && pagination.enabled ? allResults : allResults[0];

    return {
      success: true,
      data: {
        results: finalResults,
        metadata: {
          url: page.url(),
          extractedAt: new Date().toISOString(),
          pagesExtracted: currentPage,
          itemCount: Array.isArray(finalResults) ? finalResults.length : Object.keys(finalResults).length
        }
      }
    };
  } catch (error) {
    return {
      success: false,
      error: {
        message: \`Data extraction failed: \${error.message}\`,
        code: 'EXTRACTION_ERROR'
      }
    };
  }
}

// Execute the extraction
return await extractData(page);
`,
  documentation: `
## Data Extraction Template

This template extracts structured data from web pages. It handles:
- Single and multiple element extraction
- Attribute extraction (href, src, etc.)
- Data transformation and cleaning
- Pagination support
- Complex selector configurations

### Parameters

- **url** (required): The page to extract data from
- **selectors** (required): Object mapping keys to selectors
- **waitForSelector**: Wait for element before extraction
- **pagination**: Configuration for multi-page extraction
- **transform**: Data transformation rules
- **timeout**: Maximum wait time

### Selector Formats

\`\`\`javascript
{
  // Simple text extraction
  "title": "h1.page-title",
  
  // Multiple elements (add [] suffix)
  "items": ".item-name[]",
  
  // Complex extraction
  "link": {
    "selector": "a.main-link",
    "attribute": "href"
  },
  
  "images": {
    "selector": "img.product-image",
    "extract": "src",
    "multiple": true
  }
}
\`\`\`

### Transform Options

\`\`\`javascript
{
  "price": {
    "parseNumber": true
  },
  "description": {
    "trim": true,
    "lowercase": true
  },
  "tags": {
    "split": ","
  }
}
\`\`\`

### Example Usage

\`\`\`javascript
{
  "url": "https://example.com/products",
  "selectors": {
    "title": "h1",
    "price": ".price",
    "description": ".product-description",
    "images": {
      "selector": "img.product-image",
      "extract": "src",
      "multiple": true
    }
  },
  "transform": {
    "price": {
      "parseNumber": true
    }
  }
}
\`\`\`

### Best Practices

1. Use specific selectors to avoid ambiguity
2. Test selectors in browser DevTools first
3. Handle missing elements gracefully
4. Use transformations for data cleaning
5. Limit pagination to avoid excessive requests
`,
  examples: [
    {
      title: 'Extract product data',
      description: 'Extract product information from e-commerce page',
      parameters: {
        url: 'https://shop.example.com/product/123',
        selectors: {
          title: 'h1.product-title',
          price: '.price-now',
          description: '.product-description',
          images: 'img.product-image[]',
          availability: '.stock-status'
        },
        transform: {
          price: { parseNumber: true }
        }
      }
    },
    {
      title: 'Extract table data',
      description: 'Extract data from HTML table',
      parameters: {
        url: 'https://example.com/data-table',
        selectors: {
          headers: 'table thead th[]',
          rows: {
            selector: 'table tbody tr',
            multiple: true,
            extract: 'html'
          }
        },
        waitForSelector: 'table'
      }
    },
    {
      title: 'Extract with pagination',
      description: 'Extract data across multiple pages',
      parameters: {
        url: 'https://example.com/listings',
        selectors: {
          titles: '.listing-title[]',
          prices: '.listing-price[]',
          links: {
            selector: '.listing-link',
            attribute: 'href',
            multiple: true
          }
        },
        pagination: {
          enabled: true,
          nextButtonSelector: '.pagination-next',
          maxPages: 5,
          waitAfterClick: 2000
        }
      }
    }
  ]
};