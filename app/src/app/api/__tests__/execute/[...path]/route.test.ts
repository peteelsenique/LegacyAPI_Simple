import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST, PUT, DELETE, PATCH } from '@/app/api/execute/[...path]/route';
import { EndpointRepository } from '@/lib/repositories/endpoint.repository';
import { PlaywrightExecutor } from '@/lib/playwright-executor';

// Mock dependencies
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn(),
    auth: {
      getUser: vi.fn()
    }
  }))
}));

vi.mock('@/lib/repositories/endpoint.repository');
vi.mock('@/lib/playwright-executor');

describe('/api/execute/[...path]', () => {
  let mockEndpointRepo: ReturnType<typeof vi.fn>;
  let mockExecutor: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();

    // Setup mock repository
    mockEndpointRepo = {
      findByPathAndMethod: vi.fn()
    };
    vi.mocked(EndpointRepository).mockImplementation(() => mockEndpointRepo);

    // Setup mock executor
    mockExecutor = {
      initialize: vi.fn(),
      execute: vi.fn()
    };
    vi.mocked(PlaywrightExecutor).mockImplementation(() => mockExecutor);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('GET handler', () => {
    it('should execute endpoint script successfully', async () => {
      const mockEndpoint = {
        id: '123',
        path: '/api/test',
        method: 'GET',
        name: 'Test Endpoint',
        scriptCode: 'function handleRequest(ctx) { return { message: "Hello" }; }',
        timeoutSeconds: 30,
        isActive: true
      };

      const mockExecutionResult = {
        success: true,
        data: { message: 'Hello' },
        executionTime: 100
      };

      mockEndpointRepo.findByPathAndMethod.mockResolvedValue(mockEndpoint);
      mockExecutor.execute.mockResolvedValue(mockExecutionResult);

      const request = new NextRequest('http://localhost:3000/api/execute/test', {
        method: 'GET'
      });

      const response = await GET(request, { params: { path: ['test'] } });
      const data = await response.json();

      expect(mockEndpointRepo.findByPathAndMethod).toHaveBeenCalledWith('/api/test', 'GET');
      expect(mockExecutor.execute).toHaveBeenCalledWith(
        mockEndpoint,
        expect.objectContaining({
          method: 'GET',
          url: 'http://localhost:3000/api/execute/test',
          params: {},
          headers: expect.any(Object),
          body: {},
          ip: 'unknown'
        })
      );
      expect(data).toEqual({
        success: true,
        data: { message: 'Hello' },
        executionTime: 100
      });
    });

    it('should return 404 for non-existent endpoint', async () => {
      mockEndpointRepo.findByPathAndMethod.mockResolvedValue(null);

      const request = new NextRequest('http://localhost:3000/api/execute/nonexistent', {
        method: 'GET'
      });

      const response = await GET(request, { params: { path: ['nonexistent'] } });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error.code).toBe('ENDPOINT_NOT_FOUND');
    });

    it('should return 404 for inactive endpoint', async () => {
      const mockEndpoint = {
        id: '123',
        path: '/api/test',
        method: 'GET',
        isActive: false
      };

      mockEndpointRepo.findByPathAndMethod.mockResolvedValue(mockEndpoint);

      const request = new NextRequest('http://localhost:3000/api/execute/test', {
        method: 'GET'
      });

      const response = await GET(request, { params: { path: ['test'] } });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error.code).toBe('ENDPOINT_NOT_FOUND');
    });

    it('should handle script execution errors', async () => {
      const mockEndpoint = {
        id: '123',
        path: '/api/test',
        method: 'GET',
        isActive: true
      };

      const mockExecutionResult = {
        success: false,
        error: {
          code: 'EXECUTION_ERROR',
          message: 'Script failed',
          statusCode: 500
        },
        executionTime: 50
      };

      mockEndpointRepo.findByPathAndMethod.mockResolvedValue(mockEndpoint);
      mockExecutor.execute.mockResolvedValue(mockExecutionResult);

      const request = new NextRequest('http://localhost:3000/api/execute/test', {
        method: 'GET'
      });

      const response = await GET(request, { params: { path: ['test'] } });
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toEqual({
        success: false,
        error: {
          code: 'EXECUTION_ERROR',
          message: 'Script failed',
          details: undefined
        }
      });
    });
  });

  describe('POST handler', () => {
    it('should execute endpoint with body parameters', async () => {
      const mockEndpoint = {
        id: '123',
        path: '/api/submit',
        method: 'POST',
        isActive: true
      };

      const mockExecutionResult = {
        success: true,
        data: { status: 'submitted' },
        executionTime: 150
      };

      mockEndpointRepo.findByPathAndMethod.mockResolvedValue(mockEndpoint);
      mockExecutor.execute.mockResolvedValue(mockExecutionResult);

      const requestBody = { name: 'Test', value: 123 };
      const request = new NextRequest('http://localhost:3000/api/execute/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      const response = await POST(request, { params: { path: ['submit'] } });
      const data = await response.json();

      expect(mockEndpointRepo.findByPathAndMethod).toHaveBeenCalledWith('/api/submit', 'POST');
      expect(mockExecutor.execute).toHaveBeenCalledWith(
        mockEndpoint,
        expect.objectContaining({
          method: 'POST',
          params: requestBody,
          body: requestBody
        })
      );
      expect(data.success).toBe(true);
    });

    it('should handle file download responses', async () => {
      const mockEndpoint = {
        id: '123',
        path: '/api/download',
        method: 'GET',
        isActive: true
      };

      const mockFile = Buffer.from('test file content');
      const mockExecutionResult = {
        success: true,
        file: {
          buffer: mockFile,
          filename: 'test.txt',
          mimeType: 'text/plain'
        },
        executionTime: 200
      };

      mockEndpointRepo.findByPathAndMethod.mockResolvedValue(mockEndpoint);
      mockExecutor.execute.mockResolvedValue(mockExecutionResult);

      const request = new NextRequest('http://localhost:3000/api/execute/download', {
        method: 'GET'
      });

      const response = await GET(request, { params: { path: ['download'] } });

      expect(response.headers.get('content-type')).toBe('text/plain');
      expect(response.headers.get('content-disposition')).toBe('attachment; filename="test.txt"');
      expect(response.headers.get('content-length')).toBe(mockFile.length.toString());
    });
  });

  describe('Dynamic path extraction', () => {
    it('should handle multi-segment paths', async () => {
      const mockEndpoint = {
        id: '123',
        path: '/api/users/profile/settings',
        method: 'GET',
        isActive: true
      };

      mockEndpointRepo.findByPathAndMethod.mockResolvedValue(mockEndpoint);
      mockExecutor.execute.mockResolvedValue({
        success: true,
        data: {},
        executionTime: 100
      });

      const request = new NextRequest('http://localhost:3000/api/execute/users/profile/settings', {
        method: 'GET'
      });

      await GET(request, { params: { path: ['users', 'profile', 'settings'] } });

      expect(mockEndpointRepo.findByPathAndMethod).toHaveBeenCalledWith(
        '/api/users/profile/settings',
        'GET'
      );
    });

    it('should extract query parameters', async () => {
      const mockEndpoint = {
        id: '123',
        path: '/api/search',
        method: 'GET',
        isActive: true
      };

      mockEndpointRepo.findByPathAndMethod.mockResolvedValue(mockEndpoint);
      mockExecutor.execute.mockResolvedValue({
        success: true,
        data: {},
        executionTime: 100
      });

      const request = new NextRequest('http://localhost:3000/api/execute/search?q=test&limit=10', {
        method: 'GET'
      });

      await GET(request, { params: { path: ['search'] } });

      expect(mockExecutor.execute).toHaveBeenCalledWith(
        mockEndpoint,
        expect.objectContaining({
          params: { q: 'test', limit: '10' }
        })
      );
    });
  });

  describe('All HTTP methods', () => {
    const methods = [
      { handler: PUT, method: 'PUT' },
      { handler: DELETE, method: 'DELETE' },
      { handler: PATCH, method: 'PATCH' }
    ];

    methods.forEach(({ handler, method }) => {
      it(`should handle ${method} requests`, async () => {
        const mockEndpoint = {
          id: '123',
          path: '/api/resource',
          method,
          isActive: true
        };

        mockEndpointRepo.findByPathAndMethod.mockResolvedValue(mockEndpoint);
        mockExecutor.execute.mockResolvedValue({
          success: true,
          data: { result: 'ok' },
          executionTime: 100
        });

        const request = new NextRequest('http://localhost:3000/api/execute/resource', {
          method
        });

        const response = await handler(request, { params: { path: ['resource'] } });
        const data = await response.json();

        expect(mockEndpointRepo.findByPathAndMethod).toHaveBeenCalledWith('/api/resource', method);
        expect(data.success).toBe(true);
      });
    });
  });
});