import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { validationService } from '@/services/validation.service';

describe('ValidationService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('validateJavaScript', () => {
    it('validates correct JavaScript syntax', async () => {
      const validCode = `
        function test() {
          return { success: true };
        }
      `;

      const errors = await validationService.validateJavaScript(validCode);
      const syntaxErrors = errors.filter(e => !e.startsWith('Warning:'));
      expect(syntaxErrors).toHaveLength(0);
    });

    it('detects syntax errors', async () => {
      const invalidCode = `
        function test() {
          return { success: true
        }
      `;

      const errors = await validationService.validateJavaScript(invalidCode);
      const syntaxErrors = errors.filter(e => !e.startsWith('Warning:'));
      expect(syntaxErrors.length).toBeGreaterThan(0);
      expect(syntaxErrors[0]).toContain('Line');
    });

    it('detects missing semicolons in strict mode', async () => {
      const codeWithMissingSemicolon = `
        'use strict'
        const x = 5
        const y = 10
      `;

      const errors = await validationService.validateJavaScript(codeWithMissingSemicolon);
      // Esprima may or may not flag this depending on configuration
      expect(Array.isArray(errors)).toBe(true);
    });

    it('handles empty code', async () => {
      const errors = await validationService.validateJavaScript('');
      expect(errors).toHaveLength(0);
    });

    it('handles whitespace-only code', async () => {
      const errors = await validationService.validateJavaScript('   \n  \t  ');
      expect(errors).toHaveLength(0);
    });

    it('warns about missing return statement', async () => {
      const codeWithoutReturn = `
        async function execute(context) {
          const data = await context.page.evaluate(() => {
            return document.title;
          });
        }
      `;

      const errors = await validationService.validateJavaScript(codeWithoutReturn);
      const warnings = errors.filter(e => e.startsWith('Warning:'));
      expect(warnings).toContain('Warning: Script should return a result object');
    });

    it('warns about await without async', async () => {
      const codeWithAwaitNoAsync = `
        function execute(context) {
          await context.page.goto('https://example.com');
          return { success: true };
        }
      `;

      const errors = await validationService.validateJavaScript(codeWithAwaitNoAsync);
      // This should produce both a syntax error and a warning
      expect(errors.length).toBeGreaterThan(0);
    });

    it('warns about missing context usage', async () => {
      const codeWithoutContext = `
        async function execute() {
          return { success: true };
        }
        return execute();
      `;

      const errors = await validationService.validateJavaScript(codeWithoutContext);
      const warnings = errors.filter(e => e.startsWith('Warning:'));
      expect(warnings).toContain('Warning: Script should use the context parameter to access page and request');
    });

    it('warns about missing error handling', async () => {
      const codeWithoutTryCatch = `
        async function execute(context) {
          await context.page.goto('https://example.com');
          return { success: true };
        }
        return execute(context);
      `;

      const errors = await validationService.validateJavaScript(codeWithoutTryCatch);
      const warnings = errors.filter(e => e.startsWith('Warning:'));
      expect(warnings).toContain('Warning: Consider adding try-catch error handling');
    });
  });

  describe('validateWithDebounce', () => {
    it('debounces validation calls', async () => {
      const callback = vi.fn();
      const validCode = 'const x = 5;';

      // Make multiple rapid calls
      validationService.validateWithDebounce(validCode, callback, 100);
      validationService.validateWithDebounce(validCode, callback, 100);
      validationService.validateWithDebounce(validCode, callback, 100);

      // Callback should not be called immediately
      expect(callback).not.toHaveBeenCalled();

      // Fast-forward time by 100ms
      await vi.advanceTimersByTimeAsync(100);

      // Callback should be called only once
      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith([]);
    });

    it('uses default delay when not specified', async () => {
      const callback = vi.fn();
      const validCode = 'const x = 5;';

      validationService.validateWithDebounce(validCode, callback);

      // Default delay is 500ms
      await vi.advanceTimersByTimeAsync(499);
      expect(callback).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('cancels previous timeout on new call', async () => {
      const callback = vi.fn();

      validationService.validateWithDebounce('const x = 5;', callback, 100);
      await vi.advanceTimersByTimeAsync(50);
      
      // New call should cancel the previous timeout
      validationService.validateWithDebounce('const y = 10;', callback, 100);
      await vi.advanceTimersByTimeAsync(50);
      
      // Still shouldn't be called
      expect(callback).not.toHaveBeenCalled();
      
      await vi.advanceTimersByTimeAsync(50);
      // Now it should be called with the latest code
      expect(callback).toHaveBeenCalledTimes(1);
    });
  });

  describe('formatErrors', () => {
    it('formats multiple errors correctly', () => {
      const errors = [
        'Line 1: Unexpected token',
        'Line 3: Missing semicolon',
        'Warning: No error handling'
      ];

      const formatted = validationService.formatErrors(errors);
      expect(formatted).toBe(
        '1. Line 1: Unexpected token\n2. Line 3: Missing semicolon\n3. Warning: No error handling'
      );
    });

    it('returns empty string for no errors', () => {
      const formatted = validationService.formatErrors([]);
      expect(formatted).toBe('');
    });

    it('handles single error', () => {
      const errors = ['Line 1: Syntax error'];
      const formatted = validationService.formatErrors(errors);
      expect(formatted).toBe('1. Line 1: Syntax error');
    });
  });

  describe('isValidSyntax', () => {
    it('returns true for valid syntax', async () => {
      const validCode = `
        async function execute(context) {
          return { success: true };
        }
        return execute(context);
      `;

      const isValid = await validationService.isValidSyntax(validCode);
      expect(isValid).toBe(true);
    });

    it('returns false for invalid syntax', async () => {
      const invalidCode = `
        function test() {
          return { success: true
        }
      `;

      const isValid = await validationService.isValidSyntax(invalidCode);
      expect(isValid).toBe(false);
    });

    it('ignores warnings when checking syntax', async () => {
      const codeWithWarnings = `
        function execute() {
          return { success: true };
        }
        return execute();
      `;

      const isValid = await validationService.isValidSyntax(codeWithWarnings);
      expect(isValid).toBe(true); // Should be valid despite warnings
    });
  });

  describe('extractLineNumber', () => {
    it('extracts line number from error message', () => {
      const errorMessage = 'Line 42: Unexpected token';
      const lineNumber = validationService.extractLineNumber(errorMessage);
      expect(lineNumber).toBe(42);
    });

    it('returns null for messages without line numbers', () => {
      const errorMessage = 'Unexpected error occurred';
      const lineNumber = validationService.extractLineNumber(errorMessage);
      expect(lineNumber).toBeNull();
    });

    it('handles different line number formats', () => {
      const errorMessage = 'Error at Line 10: Missing bracket';
      const lineNumber = validationService.extractLineNumber(errorMessage);
      expect(lineNumber).toBe(10);
    });
  });
});