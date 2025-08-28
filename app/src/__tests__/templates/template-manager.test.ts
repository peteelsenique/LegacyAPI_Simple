import { describe, it, expect, beforeEach } from 'vitest';
import { TemplateManager } from '../../../templates/playwright/template-manager';
import { Template } from '../../../templates/playwright/types';

describe('TemplateManager', () => {
  let templateManager: TemplateManager;

  beforeEach(() => {
    templateManager = new TemplateManager();
  });

  describe('Template Loading', () => {
    it('should load all five core templates', () => {
      const templates = templateManager.listTemplates();
      expect(templates).toHaveLength(5);
      
      const templateIds = templates.map(t => t.id);
      expect(templateIds).toContain('file-download');
      expect(templateIds).toContain('form-submission');
      expect(templateIds).toContain('navigation-workflow');
      expect(templateIds).toContain('data-extraction');
      expect(templateIds).toContain('authentication');
    });

    it('should get a template by ID', () => {
      const template = templateManager.getTemplate('file-download');
      expect(template).toBeDefined();
      expect(template?.name).toBe('File Download Automation');
    });

    it('should return undefined for non-existent template ID', () => {
      const template = templateManager.getTemplate('non-existent');
      expect(template).toBeUndefined();
    });
  });

  describe('Template Filtering', () => {
    it('should filter templates by category', () => {
      const formTemplates = templateManager.listTemplates('form');
      expect(formTemplates).toHaveLength(1);
      expect(formTemplates[0].category).toBe('form');
    });

    it('should return all templates when no category specified', () => {
      const templates = templateManager.listTemplates();
      expect(templates.length).toBeGreaterThan(0);
    });

    it('should get all unique categories', () => {
      const categories = templateManager.getCategories();
      expect(categories).toContain('file-download');
      expect(categories).toContain('form');
      expect(categories).toContain('navigation');
      expect(categories).toContain('data-extraction');
      expect(categories).toContain('authentication');
    });
  });

  describe('Template Search', () => {
    it('should search templates by name', () => {
      const results = templateManager.searchTemplates('download');
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toContain('Download');
    });

    it('should search templates by description', () => {
      const results = templateManager.searchTemplates('form');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some(t => t.category === 'form')).toBe(true);
    });

    it('should be case-insensitive', () => {
      const results1 = templateManager.searchTemplates('DOWNLOAD');
      const results2 = templateManager.searchTemplates('download');
      expect(results1).toEqual(results2);
    });
  });

  describe('Parameter Validation', () => {
    it('should validate required parameters', () => {
      const result = templateManager.validateParameters('file-download', {});
      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Required parameter 'url' is missing");
    });

    it('should validate parameter types', () => {
      const result = templateManager.validateParameters('file-download', {
        url: 123, // Should be string
        downloadSelector: 'button'
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('should be of type'))).toBe(true);
    });

    it('should validate parameter patterns', () => {
      const result = templateManager.validateParameters('file-download', {
        url: 'invalid-url',
        downloadSelector: 'button'
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('does not match pattern'))).toBe(true);
    });

    it('should validate numeric ranges', () => {
      const result = templateManager.validateParameters('file-download', {
        url: 'https://example.com',
        downloadSelector: 'button',
        timeout: 999 // Below minimum
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('must be at least'))).toBe(true);
    });

    it('should warn about unknown parameters', () => {
      const result = templateManager.validateParameters('file-download', {
        url: 'https://example.com',
        downloadSelector: 'button',
        unknownParam: 'value'
      });
      expect(result.valid).toBe(true);
      expect(result.warnings).toContain("Unknown parameter 'unknownParam' will be ignored");
    });

    it('should pass validation with correct parameters', () => {
      const result = templateManager.validateParameters('file-download', {
        url: 'https://example.com',
        downloadSelector: 'button.download'
      });
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Template Application', () => {
    it('should apply a template with parameters', () => {
      const result = templateManager.applyTemplate('file-download', {
        url: 'https://example.com',
        downloadSelector: 'button.download',
        timeout: 30000
      });
      
      expect(result).toBeDefined();
      expect(result?.script).toContain('https://example.com');
      expect(result?.script).toContain('button.download');
      expect(result?.returnType).toBe('file');
    });

    it('should apply defaults for optional parameters', () => {
      const result = templateManager.applyTemplate('file-download', {
        url: 'https://example.com',
        downloadSelector: 'button'
      });
      
      expect(result).toBeDefined();
      expect(result?.script).toContain('30000'); // Default timeout
    });

    it('should throw error for invalid parameters', () => {
      expect(() => {
        templateManager.applyTemplate('file-download', {});
      }).toThrow('Invalid parameters');
    });

    it('should throw error for non-existent template', () => {
      expect(() => {
        templateManager.applyTemplate('non-existent', {});
      }).toThrow("Template with ID 'non-existent' not found");
    });

    it('should handle complex parameter types', () => {
      const result = templateManager.applyTemplate('form-submission', {
        url: 'https://example.com/form',
        formData: {
          name: 'John Doe',
          email: 'john@example.com'
        },
        submitSelector: 'button[type="submit"]'
      });
      
      expect(result).toBeDefined();
      expect(result?.script).toContain('John Doe');
      expect(result?.script).toContain('john@example.com');
    });

    it('should handle array parameters', () => {
      const result = templateManager.applyTemplate('navigation-workflow', {
        startUrl: 'https://example.com',
        steps: [
          { action: 'click', selector: 'button' },
          { action: 'fill', selector: 'input', value: 'test' }
        ]
      });
      
      expect(result).toBeDefined();
      expect(result?.script).toContain('click');
      expect(result?.script).toContain('fill');
    });
  });

  describe('Template Structure', () => {
    it('should have all required template properties', () => {
      const templates = templateManager.listTemplates();
      
      templates.forEach(template => {
        expect(template).toHaveProperty('id');
        expect(template).toHaveProperty('name');
        expect(template).toHaveProperty('description');
        expect(template).toHaveProperty('category');
        expect(template).toHaveProperty('parameters');
        expect(template).toHaveProperty('script');
        expect(template).toHaveProperty('examples');
        expect(template).toHaveProperty('returnType');
      });
    });

    it('should have valid parameter definitions', () => {
      const templates = templateManager.listTemplates();
      
      templates.forEach(template => {
        template.parameters.forEach(param => {
          expect(param).toHaveProperty('name');
          expect(param).toHaveProperty('type');
          expect(param).toHaveProperty('required');
          expect(param).toHaveProperty('description');
        });
      });
    });

    it('should have at least one example per template', () => {
      const templates = templateManager.listTemplates();
      
      templates.forEach(template => {
        expect(template.examples.length).toBeGreaterThan(0);
        
        template.examples.forEach(example => {
          expect(example).toHaveProperty('title');
          expect(example).toHaveProperty('description');
          expect(example).toHaveProperty('parameters');
        });
      });
    });
  });
});