import { FileDownloadResult, FileDownloadOptions } from '@/packages/shared/src/types/download.types';
import * as path from 'path';

// Vercel Edge Function limit is 4.5MB for response body
const DEFAULT_MAX_FILE_SIZE = 4.5 * 1024 * 1024; // 4.5MB

// Common MIME types mapping
const MIME_TYPES: Record<string, string> = {
  // Documents
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  
  // Text
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.html': 'text/html',
  '.htm': 'text/html',
  
  // Images
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  
  // Archives
  '.zip': 'application/zip',
  '.tar': 'application/x-tar',
  '.gz': 'application/gzip',
  '.rar': 'application/vnd.rar',
  '.7z': 'application/x-7z-compressed',
  
  // Media
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.avi': 'video/x-msvideo',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  
  // Others
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.md': 'text/markdown',
};

// Allowed MIME types for security
const DEFAULT_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'text/csv',
  'application/json',
  'text/plain',
  'image/jpeg',
  'image/png',
  'image/gif',
  'application/zip',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

/**
 * Detects MIME type from filename extension or buffer magic numbers
 */
export function detectMimeType(filename: string, buffer?: Buffer): string {
  // First try to detect from buffer magic numbers if available
  if (buffer && buffer.length >= 4) {
    const magicNumbers = buffer.subarray(0, 4).toString('hex');
    
    // Check common file signatures
    if (magicNumbers.startsWith('25504446')) return 'application/pdf'; // PDF
    if (magicNumbers.startsWith('504b0304')) return 'application/zip'; // ZIP
    if (magicNumbers.startsWith('ffd8ff')) return 'image/jpeg'; // JPEG
    if (magicNumbers.startsWith('89504e47')) return 'image/png'; // PNG
    if (magicNumbers.startsWith('47494638')) return 'image/gif'; // GIF
  }
  
  // Fallback to extension-based detection
  const ext = path.extname(filename).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

/**
 * Validates buffer size against limits
 */
export function validateBufferSize(
  buffer: Buffer,
  options?: FileDownloadOptions
): { valid: boolean; error?: string } {
  const maxSize = options?.maxSizeBytes || DEFAULT_MAX_FILE_SIZE;
  
  if (buffer.length > maxSize) {
    return {
      valid: false,
      error: `File size (${buffer.length} bytes) exceeds maximum allowed size (${maxSize} bytes)`,
    };
  }
  
  return { valid: true };
}

/**
 * Sanitizes filename to prevent path traversal attacks
 */
export function sanitizeFilename(filename: string): string {
  // Remove any directory components
  const basename = path.basename(filename);
  
  // Remove or replace dangerous characters
  return basename
    .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace unsafe chars with underscore
    .replace(/^\.+/, '') // Remove leading dots
    .substring(0, 255); // Limit length
}

/**
 * Validates MIME type against allowed list
 */
export function validateMimeType(
  mimeType: string,
  options?: FileDownloadOptions
): { valid: boolean; error?: string } {
  const allowedTypes = options?.allowedMimeTypes || DEFAULT_ALLOWED_MIME_TYPES;
  
  if (!allowedTypes.includes(mimeType)) {
    return {
      valid: false,
      error: `MIME type '${mimeType}' is not in the allowed list`,
    };
  }
  
  return { valid: true };
}

/**
 * Converts base64 string to Buffer
 */
export function base64ToBuffer(base64String: string): Buffer {
  // Remove data URL prefix if present
  const base64Data = base64String.replace(/^data:.*?;base64,/, '');
  return Buffer.from(base64Data, 'base64');
}

/**
 * Creates a FileDownloadResult from various input formats
 */
export function createFileDownloadResult(
  data: Buffer | string,
  filename: string,
  mimeType?: string,
  options?: FileDownloadOptions
): { result?: FileDownloadResult; error?: string } {
  try {
    // Sanitize filename
    const sanitizedFilename = sanitizeFilename(filename);
    
    // Convert data to Buffer if needed
    let buffer: Buffer;
    if (typeof data === 'string') {
      // Assume base64 encoded if string
      buffer = base64ToBuffer(data);
    } else {
      buffer = data;
    }
    
    // Validate buffer size
    const sizeValidation = validateBufferSize(buffer, options);
    if (!sizeValidation.valid) {
      return { error: sizeValidation.error };
    }
    
    // Detect MIME type
    const detectedMimeType = mimeType || detectMimeType(sanitizedFilename, buffer);
    
    // Validate MIME type
    const mimeValidation = validateMimeType(detectedMimeType, options);
    if (!mimeValidation.valid) {
      return { error: mimeValidation.error };
    }
    
    return {
      result: {
        buffer,
        filename: sanitizedFilename,
        mimeType: detectedMimeType,
        size: buffer.length,
      },
    };
  } catch (error) {
    return {
      error: `Failed to create file download result: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}