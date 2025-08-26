import { describe, it, expect } from 'vitest';
import {
  detectMimeType,
  validateBufferSize,
  sanitizeFilename,
  validateMimeType,
  base64ToBuffer,
  createFileDownloadResult,
} from '../file-download';

describe('File Download Utility', () => {
  describe('detectMimeType', () => {
    it('should detect PDF files correctly', () => {
      const pdfBuffer = Buffer.from([0x25, 0x50, 0x44, 0x46]); // PDF magic numbers
      expect(detectMimeType('document.pdf', pdfBuffer)).toBe('application/pdf');
    });

    it('should detect JPEG files correctly', () => {
      const jpegBuffer = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]);
      expect(detectMimeType('image.jpg', jpegBuffer)).toBe('image/jpeg');
    });

    it('should detect PNG files correctly', () => {
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4E, 0x47]);
      expect(detectMimeType('image.png', pngBuffer)).toBe('image/png');
    });

    it('should detect CSV files by extension', () => {
      expect(detectMimeType('data.csv')).toBe('text/csv');
    });

    it('should detect JSON files by extension', () => {
      expect(detectMimeType('config.json')).toBe('application/json');
    });

    it('should fallback to application/octet-stream for unknown types', () => {
      expect(detectMimeType('unknown.xyz')).toBe('application/octet-stream');
    });

    it('should handle uppercase extensions', () => {
      expect(detectMimeType('DOCUMENT.PDF')).toBe('application/pdf');
    });
  });

  describe('validateBufferSize', () => {
    it('should accept buffers under the default limit', () => {
      const buffer = Buffer.alloc(1024 * 1024); // 1MB
      const result = validateBufferSize(buffer);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject buffers over the default limit', () => {
      const buffer = Buffer.alloc(5 * 1024 * 1024); // 5MB
      const result = validateBufferSize(buffer);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('exceeds maximum allowed size');
    });

    it('should respect custom size limits', () => {
      const buffer = Buffer.alloc(2 * 1024); // 2KB
      const result = validateBufferSize(buffer, { maxSizeBytes: 1024 }); // 1KB limit
      expect(result.valid).toBe(false);
    });
  });

  describe('sanitizeFilename', () => {
    it('should remove path traversal attempts', () => {
      expect(sanitizeFilename('../../../etc/passwd')).toBe('passwd');
      expect(sanitizeFilename('..\\..\\windows\\system32\\config')).toBe('config');
    });

    it('should remove dangerous characters', () => {
      expect(sanitizeFilename('file<>:"|?*.txt')).toBe('file_______.txt');
    });

    it('should remove leading dots', () => {
      expect(sanitizeFilename('...hidden.txt')).toBe('hidden.txt');
    });

    it('should limit filename length', () => {
      const longName = 'a'.repeat(300) + '.txt';
      const sanitized = sanitizeFilename(longName);
      expect(sanitized.length).toBeLessThanOrEqual(255);
    });

    it('should preserve valid characters', () => {
      expect(sanitizeFilename('valid-file_name.123.txt')).toBe('valid-file_name.123.txt');
    });
  });

  describe('validateMimeType', () => {
    it('should accept allowed MIME types', () => {
      const result = validateMimeType('application/pdf');
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject disallowed MIME types', () => {
      const result = validateMimeType('application/x-executable');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('not in the allowed list');
    });

    it('should respect custom allowed types', () => {
      const result = validateMimeType('text/html', {
        allowedMimeTypes: ['text/html', 'text/css'],
      });
      expect(result.valid).toBe(true);
    });
  });

  describe('base64ToBuffer', () => {
    it('should convert base64 string to buffer', () => {
      const base64 = 'SGVsbG8gV29ybGQ='; // "Hello World"
      const buffer = base64ToBuffer(base64);
      expect(buffer.toString()).toBe('Hello World');
    });

    it('should handle data URL format', () => {
      const dataUrl = 'data:text/plain;base64,SGVsbG8gV29ybGQ=';
      const buffer = base64ToBuffer(dataUrl);
      expect(buffer.toString()).toBe('Hello World');
    });

    it('should handle empty strings', () => {
      const buffer = base64ToBuffer('');
      expect(buffer.length).toBe(0);
    });
  });

  describe('createFileDownloadResult', () => {
    it('should create result from buffer', () => {
      const buffer = Buffer.from('test content');
      const { result, error } = createFileDownloadResult(
        buffer,
        'test.txt',
        'text/plain'
      );
      
      expect(error).toBeUndefined();
      expect(result).toBeDefined();
      expect(result?.filename).toBe('test.txt');
      expect(result?.mimeType).toBe('text/plain');
      expect(result?.buffer.toString()).toBe('test content');
      expect(result?.size).toBe(buffer.length);
    });

    it('should create result from base64 string', () => {
      const base64 = 'SGVsbG8gV29ybGQ='; // "Hello World"
      const { result, error } = createFileDownloadResult(
        base64,
        'hello.txt',
        'text/plain'
      );
      
      expect(error).toBeUndefined();
      expect(result?.buffer.toString()).toBe('Hello World');
    });

    it('should auto-detect MIME type', () => {
      const buffer = Buffer.from('test');
      const { result } = createFileDownloadResult(buffer, 'test.json');
      expect(result?.mimeType).toBe('application/json');
    });

    it('should sanitize filename', () => {
      const buffer = Buffer.from('test');
      const { result } = createFileDownloadResult(
        buffer,
        '../dangerous/file.txt',
        'text/plain'
      );
      expect(result?.filename).toBe('file.txt');
    });

    it('should validate file size', () => {
      const largeBuffer = Buffer.alloc(10 * 1024 * 1024); // 10MB
      const { result, error } = createFileDownloadResult(
        largeBuffer,
        'large.bin',
        'application/octet-stream',
        { maxSizeBytes: 1024 * 1024, allowedMimeTypes: ['application/octet-stream'] }
      );
      
      expect(result).toBeUndefined();
      expect(error).toContain('exceeds maximum allowed size');
    });

    it('should validate MIME type', () => {
      const buffer = Buffer.from('test');
      const { result, error } = createFileDownloadResult(
        buffer,
        'test.exe',
        'application/x-executable'
      );
      
      expect(result).toBeUndefined();
      expect(error).toContain('not in the allowed list');
    });
  });
});