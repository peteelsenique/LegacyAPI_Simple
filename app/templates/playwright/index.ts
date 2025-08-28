/**
 * Playwright Templates - Main export file
 */

export * from './types';
export * from './template-manager';

// Re-export individual templates
export { fileDownloadTemplate } from './templates/file-download';
export { formSubmissionTemplate } from './templates/form-submission';
export { navigationWorkflowTemplate } from './templates/navigation-workflow';
export { dataExtractionTemplate } from './templates/data-extraction';
export { authenticationTemplate } from './templates/authentication';

// Export template manager singleton
export { templateManager as default } from './template-manager';