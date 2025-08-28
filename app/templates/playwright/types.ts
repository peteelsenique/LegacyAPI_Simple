/**
 * Template system types for Playwright automation templates
 */

export interface TemplateParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  required: boolean;
  default?: any;
  description: string;
  validation?: {
    pattern?: string;
    min?: number;
    max?: number;
    enum?: any[];
  };
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: 'file-download' | 'form' | 'navigation' | 'data-extraction' | 'authentication';
  parameters: TemplateParameter[];
  script: string;
  examples: TemplateExample[];
  documentation?: string;
  timeout?: number;
  returnType: 'json' | 'file' | 'text' | 'html';
}

export interface TemplateExample {
  title: string;
  description: string;
  parameters: Record<string, any>;
  expectedOutput?: any;
}

export interface TemplateValidationResult {
  valid: boolean;
  errors: string[];
  warnings?: string[];
}

export interface AppliedTemplate {
  script: string;
  parameters: Record<string, any>;
  returnType: string;
}