import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from '../../execute/[...path]/route';

// Mock dependencies
vi.mock('@/lib/supabase/client', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({
            data: null,
            error: { message: 'Not found' }
          }))
        }))
      }))
    }))
  }))
}));

vi.mock('@/lib/repositories/endpoint.repository', () => ({
  EndpointRepository: vi.fn().mockImplementation(() => ({
    findByPathAndMethod: vi.fn()
  }))
}));

vi.mock('@/lib/playwright-executor', () => ({
  PlaywrightExecutor: vi.fn().mockImplementation(() => ({
    initialize: vi.fn(),
    execute: vi.fn()
  }))
}));

vi.mock('@/lib/rate-limiter', () => ({
  RateLimiter: vi.fn().mockImplementation(() => ({
    check: vi.fn()
  }))
}));

describe('File Download API Route', () => {
  let mockExecutor: any;
  let mockRepository: any;

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    
    // Get mock instances
    const { PlaywrightExecutor } = require('../../../../lib/playwright-executor');
    const { EndpointRepository } = require('../../../../lib/repositories/endpoint.repository');
    
    mockExecutor = new PlaywrightExecutor();
    mockRepository = new EndpointRepository();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('File download responses', () => {
    it('should return file with correct headers when script returns file', async () => {
      // Setup mock endpoint
      const mockEndpoint = {
        id: 'test-id',
        path: '/api/download',
        method: 'GET',
        name: 'Download Test',
        scriptCode: 'return { file: ... }',
        timeoutSeconds: 30,
        isActive: true
      };

      mockRepository.findByPathAndMethod.mockResolvedValue(mockEndpoint);

      // Mock file download result
      const fileBuffer = Buffer.from('test file content');
      mockExecutor.execute.mockResolvedValue({
        success: true,
        file: {
          buffer: fileBuffer,
          filename: 'test-document.pdf',
          mimeType: 'application/pdf'
        },
        executionTime: 1000
      });

      // Create request
      const req = new NextRequest('http://localhost:3000/api/download', {
        method: 'GET',
        headers: {
          'x-forwarded-for': '127.0.0.1'
        }
      });

      // Execute route
      const response = await GET(req, { params: { path: ['download'] } });

      // Verify response
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('application/pdf');
      expect(response.headers.get('content-disposition')).toBe('attachment; filename="test-document.pdf"');
      expect(response.headers.get('content-length')).toBe(fileBuffer.length.toString());
      expect(response.headers.get('cache-control')).toBe('private, no-cache, no-store, must-revalidate');

      // Verify body
      const responseBuffer = await response.arrayBuffer();
      expect(Buffer.from(responseBuffer).toString()).toBe('test file content');
    });

    it('should handle streaming for large files', async () => {
      const mockEndpoint = {
        id: 'test-id',
        path: '/api/download-large',
        method: 'GET',
        name: 'Large Download',
        scriptCode: 'return { file: ... }',
        timeoutSeconds: 60,
        isActive: true
      };

      mockRepository.findByPathAndMethod.mockResolvedValue(mockEndpoint);

      // Create large file buffer (11MB)
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024);
      largeBuffer.fill('x');

      mockExecutor.execute.mockResolvedValue({
        success: true,
        file: {
          buffer: largeBuffer,
          filename: 'large-file.bin',
          mimeType: 'application/octet-stream'
        },
        executionTime: 2000
      });

      const req = new NextRequest('http://localhost:3000/api/download-large', {
        method: 'GET',
        headers: {
          'x-forwarded-for': '127.0.0.1'
        }
      });

      const response = await GET(req, { params: { path: ['download-large'] } });

      // Verify streaming headers
      expect(response.status).toBe(200);
      expect(response.headers.get('transfer-encoding')).toBe('chunked');
      expect(response.headers.get('content-length')).toBe(largeBuffer.length.toString());

      // Verify we got a readable stream
      expect(response.body).toBeDefined();
      if (response.body) {
        const reader = response.body.getReader();
        let totalBytes = 0;
        
        // Read chunks
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          totalBytes += value.length;
        }
        
        expect(totalBytes).toBe(largeBuffer.length);
      }
    });

    it('should fallback to octet-stream for unknown MIME types', async () => {
      const mockEndpoint = {
        id: 'test-id',
        path: '/api/download',
        method: 'GET',
        name: 'Download Test',
        scriptCode: 'return { file: ... }',
        timeoutSeconds: 30,
        isActive: true
      };

      mockRepository.findByPathAndMethod.mockResolvedValue(mockEndpoint);

      mockExecutor.execute.mockResolvedValue({
        success: true,
        file: {
          buffer: Buffer.from('unknown format'),
          filename: 'unknown.xyz',
          mimeType: undefined // No MIME type provided
        },
        executionTime: 500
      });

      const req = new NextRequest('http://localhost:3000/api/download', {
        method: 'GET',
        headers: {
          'x-forwarded-for': '127.0.0.1'
        }
      });

      const response = await GET(req, { params: { path: ['download'] } });

      expect(response.headers.get('content-type')).toBe('application/octet-stream');
    });

    it('should return JSON response when no file is returned', async () => {
      const mockEndpoint = {
        id: 'test-id',
        path: '/api/data',
        method: 'GET',
        name: 'Data Endpoint',
        scriptCode: 'return { data: ... }',
        timeoutSeconds: 30,
        isActive: true
      };

      mockRepository.findByPathAndMethod.mockResolvedValue(mockEndpoint);

      mockExecutor.execute.mockResolvedValue({
        success: true,
        data: { message: 'Hello World' },
        executionTime: 100
      });

      const req = new NextRequest('http://localhost:3000/api/data', {
        method: 'GET',
        headers: {
          'x-forwarded-for': '127.0.0.1'
        }
      });

      const response = await GET(req, { params: { path: ['data'] } });

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('application/json');
      
      const json = await response.json();
      expect(json).toEqual({
        success: true,
        data: { message: 'Hello World' },
        executionTime: 100
      });
    });

    it('should handle file download errors gracefully', async () => {
      const mockEndpoint = {
        id: 'test-id',
        path: '/api/download',
        method: 'GET',
        name: 'Download Test',
        scriptCode: 'return { file: ... }',
        timeoutSeconds: 30,
        isActive: true
      };

      mockRepository.findByPathAndMethod.mockResolvedValue(mockEndpoint);

      mockExecutor.execute.mockResolvedValue({
        success: false,
        error: {
          code: 'DOWNLOAD_FAILED',
          message: 'Failed to download file',
          statusCode: 500
        },
        executionTime: 1000
      });

      const req = new NextRequest('http://localhost:3000/api/download', {
        method: 'GET',
        headers: {
          'x-forwarded-for': '127.0.0.1'
        }
      });

      const response = await GET(req, { params: { path: ['download'] } });

      expect(response.status).toBe(500);
      
      const json = await response.json();
      expect(json).toEqual({
        success: false,
        error: {
          code: 'DOWNLOAD_FAILED',
          message: 'Failed to download file',
          details: undefined
        }
      });
    });
  });

  describe('POST file downloads', () => {
    it('should handle file downloads in POST requests', async () => {
      const mockEndpoint = {
        id: 'test-id',
        path: '/api/generate-report',
        method: 'POST',
        name: 'Generate Report',
        scriptCode: 'return { file: ... }',
        timeoutSeconds: 30,
        isActive: true
      };

      mockRepository.findByPathAndMethod.mockResolvedValue(mockEndpoint);

      const fileBuffer = Buffer.from('report content');
      mockExecutor.execute.mockResolvedValue({
        success: true,
        file: {
          buffer: fileBuffer,
          filename: 'report.csv',
          mimeType: 'text/csv'
        },
        executionTime: 1500
      });

      const req = new NextRequest('http://localhost:3000/api/generate-report', {
        method: 'POST',
        headers: {
          'x-forwarded-for': '127.0.0.1',
          'content-type': 'application/json'
        },
        body: JSON.stringify({ 
          startDate: '2024-01-01',
          endDate: '2024-12-31'
        })
      });

      const response = await POST(req, { params: { path: ['generate-report'] } });

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('text/csv');
      expect(response.headers.get('content-disposition')).toBe('attachment; filename="report.csv"');
    });
  });
});