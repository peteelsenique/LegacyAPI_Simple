import { Template, TemplateValidationResult, AppliedTemplate } from './types';
import { fileDownloadTemplate } from './templates/file-download';
import { formSubmissionTemplate } from './templates/form-submission';
import { navigationWorkflowTemplate } from './templates/navigation-workflow';
import { dataExtractionTemplate } from './templates/data-extraction';
import { authenticationTemplate } from './templates/authentication';

/**
 * Manages Playwright automation templates
 */
export class TemplateManager {
  private templates: Map<string, Template>;

  constructor() {
    this.templates = new Map();
    this.loadTemplates();
  }

  /**
   * Load all available templates
   */
  private loadTemplates(): void {
    const allTemplates = [
      fileDownloadTemplate,
      formSubmissionTemplate,
      navigationWorkflowTemplate,
      dataExtractionTemplate,
      authenticationTemplate,
    ];

    allTemplates.forEach(template => {
      this.templates.set(template.id, template);
    });
  }

  /**
   * Get a specific template by ID
   */
  getTemplate(id: string): Template | undefined {
    return this.templates.get(id);
  }

  /**
   * List all templates, optionally filtered by category
   */
  listTemplates(category?: string): Template[] {
    const templates = Array.from(this.templates.values());
    
    if (category) {
      return templates.filter(t => t.category === category);
    }
    
    return templates;
  }

  /**
   * Validate template parameters
   */
  validateParameters(templateId: string, params: Record<string, any>): TemplateValidationResult {
    const template = this.getTemplate(templateId);
    
    if (!template) {
      return {
        valid: false,
        errors: [`Template with ID '${templateId}' not found`]
      };
    }

    const errors: string[] = [];
    const warnings: string[] = [];

    // Check required parameters
    template.parameters.forEach(param => {
      const value = params[param.name];

      if (param.required && (value === undefined || value === null)) {
        errors.push(`Required parameter '${param.name}' is missing`);
        return;
      }

      if (value !== undefined && value !== null) {
        // Type validation
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== param.type && !(param.type === 'array' && Array.isArray(value))) {
          errors.push(`Parameter '${param.name}' should be of type '${param.type}', got '${actualType}'`);
        }

        // Additional validations
        if (param.validation) {
          if (param.validation.pattern && typeof value === 'string') {
            const regex = new RegExp(param.validation.pattern);
            if (!regex.test(value)) {
              errors.push(`Parameter '${param.name}' does not match pattern: ${param.validation.pattern}`);
            }
          }

          if (param.validation.min !== undefined && typeof value === 'number') {
            if (value < param.validation.min) {
              errors.push(`Parameter '${param.name}' must be at least ${param.validation.min}`);
            }
          }

          if (param.validation.max !== undefined && typeof value === 'number') {
            if (value > param.validation.max) {
              errors.push(`Parameter '${param.name}' must be at most ${param.validation.max}`);
            }
          }

          if (param.validation.enum && !param.validation.enum.includes(value)) {
            errors.push(`Parameter '${param.name}' must be one of: ${param.validation.enum.join(', ')}`);
          }
        }
      }
    });

    // Check for unknown parameters
    Object.keys(params).forEach(key => {
      if (!template.parameters.find(p => p.name === key)) {
        warnings.push(`Unknown parameter '${key}' will be ignored`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }

  /**
   * Apply a template with the given parameters
   */
  applyTemplate(templateId: string, customizations: Record<string, any>): AppliedTemplate | null {
    const template = this.getTemplate(templateId);
    
    if (!template) {
      throw new Error(`Template with ID '${templateId}' not found`);
    }

    const validation = this.validateParameters(templateId, customizations);
    if (!validation.valid) {
      throw new Error(`Invalid parameters: ${validation.errors.join(', ')}`);
    }

    // Merge with defaults
    const parameters: Record<string, any> = {};
    template.parameters.forEach(param => {
      if (customizations[param.name] !== undefined) {
        parameters[param.name] = customizations[param.name];
      } else if (param.default !== undefined) {
        parameters[param.name] = param.default;
      }
    });

    // Replace placeholders in script
    let script = template.script;
    
    // Replace parameter placeholders
    Object.entries(parameters).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      let replacement: string;
      
      if (typeof value === 'object') {
        replacement = JSON.stringify(value);
      } else {
        replacement = String(value);
      }
      
      script = script.replace(new RegExp(placeholder, 'g'), replacement);
    });

    return {
      script,
      parameters,
      returnType: template.returnType
    };
  }

  /**
   * Get all template categories
   */
  getCategories(): string[] {
    const categories = new Set<string>();
    this.templates.forEach(template => {
      categories.add(template.category);
    });
    return Array.from(categories);
  }

  /**
   * Search templates by name or description
   */
  searchTemplates(query: string): Template[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.templates.values()).filter(template =>
      template.name.toLowerCase().includes(lowerQuery) ||
      template.description.toLowerCase().includes(lowerQuery)
    );
  }
}

// Export singleton instance
export const templateManager = new TemplateManager();