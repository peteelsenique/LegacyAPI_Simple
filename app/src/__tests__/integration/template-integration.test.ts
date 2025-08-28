import { describe, it, expect, beforeAll } from 'vitest';
import { chromium, Browser, Page } from 'playwright';
import { templateManager } from '../../../templates/playwright';

describe('Template Integration Tests', () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await chromium.launch({ headless: true });
  });

  afterAll(async () => {
    if (browser) {
      await browser.close();
    }
  });

  beforeEach(async () => {
    const context = await browser.newContext();
    page = await context.newPage();
  });

  afterEach(async () => {
    if (page) {
      await page.close();
    }
  });

  describe('Template Script Execution', () => {
    it('should generate valid JavaScript for file download template', async () => {
      const template = templateManager.getTemplate('file-download');
      expect(template).toBeDefined();

      const result = templateManager.applyTemplate('file-download', {
        url: 'https://example.com',
        downloadSelector: 'button.download',
        timeout: 30000
      });

      expect(result).toBeDefined();
      expect(result?.script).toContain('https://example.com');
      expect(result?.script).toContain('button.download');
      
      // Verify script contains expected async function structure
      expect(result?.script).toContain('async function');
      expect(result?.script).toContain('await page');
    });

    it('should generate valid JavaScript for form submission template', async () => {
      const result = templateManager.applyTemplate('form-submission', {
        url: 'https://example.com/form',
        formData: {
          name: 'Test User',
          email: 'test@example.com'
        },
        submitSelector: 'button[type="submit"]',
        waitForNavigation: true
      });

      expect(result).toBeDefined();
      expect(result?.script).toContain('Test User');
      expect(result?.script).toContain('test@example.com');
      
      // Verify proper JSON serialization
      expect(result?.script).toContain('"name":"Test User"');
      expect(result?.script).toContain('"email":"test@example.com"');
    });

    it('should generate valid JavaScript for navigation workflow', async () => {
      const steps = [
        { action: 'click', selector: 'button#start' },
        { action: 'fill', selector: 'input#name', value: 'Test' },
        { action: 'wait', duration: 1000 },
        { action: 'extract', selector: '.result', saveAs: 'result' }
      ];

      const result = templateManager.applyTemplate('navigation-workflow', {
        startUrl: 'https://example.com',
        steps: steps,
        collectData: true
      });

      expect(result).toBeDefined();
      expect(result?.script).toContain('button#start');
      expect(result?.script).toContain('input#name');
      expect(result?.script).toContain('case \'click\'');
      expect(result?.script).toContain('case \'fill\'');
      expect(result?.script).toContain('case \'extract\'');
    });

    it('should generate valid JavaScript for data extraction', async () => {
      const selectors = {
        title: 'h1',
        price: '.price',
        images: {
          selector: 'img.product',
          multiple: true,
          extract: 'src'
        }
      };

      const result = templateManager.applyTemplate('data-extraction', {
        url: 'https://example.com/product',
        selectors: selectors,
        waitForSelector: 'h1'
      });

      expect(result).toBeDefined();
      expect(result?.script).toContain('h1');
      expect(result?.script).toContain('.price');
      expect(result?.script).toContain('img.product');
    });

    it('should generate valid JavaScript for authentication', async () => {
      const result = templateManager.applyTemplate('authentication', {
        loginUrl: 'https://example.com/login',
        credentials: {
          username: 'testuser',
          password: 'testpass123'
        },
        successIndicator: '.dashboard',
        sessionCheck: true
      });

      expect(result).toBeDefined();
      expect(result?.script).toContain('https://example.com/login');
      expect(result?.script).toContain('testuser');
      expect(result?.script).toContain('.dashboard');
      
      // Verify password is included but would be handled securely in real execution
      expect(result?.script).toContain('testpass123');
    });
  });

  describe('Template Parameter Validation', () => {
    it('should validate required parameters correctly', () => {
      const templates = templateManager.listTemplates();
      
      templates.forEach(template => {
        // Test missing required parameters
        const requiredParams = template.parameters.filter(p => p.required);
        if (requiredParams.length > 0) {
          const validation = templateManager.validateParameters(template.id, {});
          expect(validation.valid).toBe(false);
          expect(validation.errors.length).toBeGreaterThan(0);
        }
      });
    });

    it('should validate parameter types correctly', () => {
      const validation = templateManager.validateParameters('file-download', {
        url: 'https://example.com',
        downloadSelector: 'button',
        timeout: 'not-a-number' // Should be number
      });

      expect(validation.valid).toBe(false);
      expect(validation.errors.some(e => e.includes('should be of type'))).toBe(true);
    });

    it('should validate URL patterns correctly', () => {
      const validation = templateManager.validateParameters('file-download', {
        url: 'not-a-url',
        downloadSelector: 'button'
      });

      expect(validation.valid).toBe(false);
      expect(validation.errors.some(e => e.includes('does not match pattern'))).toBe(true);
    });
  });

  describe('Template Return Types', () => {
    it('should set correct return types for templates', () => {
      const fileDownload = templateManager.getTemplate('file-download');
      expect(fileDownload?.returnType).toBe('file');

      const formSubmission = templateManager.getTemplate('form-submission');
      expect(formSubmission?.returnType).toBe('json');

      const navigation = templateManager.getTemplate('navigation-workflow');
      expect(navigation?.returnType).toBe('json');

      const extraction = templateManager.getTemplate('data-extraction');
      expect(extraction?.returnType).toBe('json');

      const auth = templateManager.getTemplate('authentication');
      expect(auth?.returnType).toBe('json');
    });
  });

  describe('Template Examples', () => {
    it('should have valid examples for all templates', () => {
      const templates = templateManager.listTemplates();
      
      templates.forEach(template => {
        expect(template.examples.length).toBeGreaterThan(0);
        
        template.examples.forEach(example => {
          // Validate that example parameters match template requirements
          const validation = templateManager.validateParameters(
            template.id,
            example.parameters
          );
          
          // Examples should have valid parameters
          expect(validation.valid).toBe(true);
        });
      });
    });
  });

  describe('Template Documentation', () => {
    it('should have documentation for all templates', () => {
      const templates = templateManager.listTemplates();
      
      templates.forEach(template => {
        expect(template.documentation).toBeDefined();
        expect(template.documentation!.length).toBeGreaterThan(100);
        
        // Check for key documentation sections
        expect(template.documentation).toContain('Parameters');
        expect(template.documentation).toContain('Example');
        expect(template.documentation).toContain('Best Practices');
      });
    });
  });
});