import * as esprima from 'esprima';

class ValidationService {
  private validationTimeout: NodeJS.Timeout | null = null;
  private validationCallbacks: Map<string, (errors: string[]) => void> = new Map();

  /**
   * Validates JavaScript code syntax using esprima
   * @param code JavaScript code to validate
   * @returns Array of error messages
   */
  async validateJavaScript(code: string): Promise<string[]> {
    const errors: string[] = [];
    
    if (!code || !code.trim()) {
      return [];
    }

    try {
      // Parse the code to check for syntax errors
      esprima.parseScript(code, {
        tolerant: true,
        loc: true,
      }, (node, meta) => {
        // Check for errors in the metadata
        if (meta && 'error' in meta) {
          const error = (meta as { error: { lineNumber?: number; description?: string; message?: string } }).error;
          if (error) {
            errors.push(`Line ${error.lineNumber || 'unknown'}: ${error.description || error.message || 'Syntax error'}`);
          }
        }
      });
    } catch (error) {
      // Handle parsing errors
      const syntaxError = error as { lineNumber?: number; description?: string; message?: string };
      if (syntaxError.lineNumber) {
        errors.push(`Line ${syntaxError.lineNumber}: ${syntaxError.description || syntaxError.message}`);
      } else {
        errors.push(syntaxError.message || 'Invalid JavaScript syntax');
      }
    }

    // Additional validation for common Playwright script issues
    const additionalErrors = this.validatePlaywrightPatterns(code);
    errors.push(...additionalErrors);

    return errors;
  }

  /**
   * Validates JavaScript with debouncing
   * @param code JavaScript code to validate
   * @param callback Callback to receive validation results
   * @param delay Debounce delay in milliseconds
   */
  validateWithDebounce(
    code: string,
    callback: (errors: string[]) => void,
    delay: number = 500
  ): void {
    // Clear existing timeout
    if (this.validationTimeout) {
      clearTimeout(this.validationTimeout);
    }

    // Set new timeout
    this.validationTimeout = setTimeout(async () => {
      const errors = await this.validateJavaScript(code);
      callback(errors);
    }, delay);
  }

  /**
   * Validates common Playwright patterns and requirements
   * @param code JavaScript code to validate
   * @returns Array of warning messages
   */
  private validatePlaywrightPatterns(code: string): string[] {
    const warnings: string[] = [];

    // Check if the script has a return statement
    if (!code.includes('return')) {
      warnings.push('Warning: Script should return a result object');
    }

    // Check for async function if using await
    if (code.includes('await') && !code.includes('async')) {
      warnings.push('Warning: Using await requires an async function');
    }

    // Check for proper context usage
    if (!code.includes('context')) {
      warnings.push('Warning: Script should use the context parameter to access page and request');
    }

    // Check for try-catch error handling
    if (!code.includes('try') && !code.includes('catch')) {
      warnings.push('Warning: Consider adding try-catch error handling');
    }

    return warnings;
  }

  /**
   * Formats validation errors for display
   * @param errors Array of error messages
   * @returns Formatted error string
   */
  formatErrors(errors: string[]): string {
    if (errors.length === 0) {
      return '';
    }

    return errors.map((error, index) => `${index + 1}. ${error}`).join('\n');
  }

  /**
   * Checks if code has syntax errors
   * @param code JavaScript code to check
   * @returns True if code has no syntax errors
   */
  async isValidSyntax(code: string): Promise<boolean> {
    const errors = await this.validateJavaScript(code);
    return errors.filter(e => !e.startsWith('Warning:')).length === 0;
  }

  /**
   * Extracts line number from error message
   * @param errorMessage Error message from validation
   * @returns Line number or null
   */
  extractLineNumber(errorMessage: string): number | null {
    const match = errorMessage.match(/Line (\d+):/);
    return match ? parseInt(match[1], 10) : null;
  }
}

export const validationService = new ValidationService();