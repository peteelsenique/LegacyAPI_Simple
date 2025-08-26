import { describe, expect, test, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/endpoints/route';
import { EndpointRepository } from '@/lib/repositories';
import { validationService } from '@/services/validation.service';

// Mock dependencies
vi.mock('@/lib/repositories');
vi.mock('@/lib/supabase', () => ({
  getSupabaseServer: vi.fn(() => 'mocked-supabase-client')
}));
vi.mock('@/services/validation.service', () => ({
  validationService: {
    validateJavaScript: vi.fn()
  }
}));

describe('GET /api/endpoints', () => {
  let mockRepository: {
    findAll: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockRepository = {
      findAll: vi.fn()
    };
    (EndpointRepository as unknown as ReturnType<typeof vi.fn>).mockImplementation(() => mockRepository);
  });

  test('should return paginated endpoints with default parameters', async () => {
    const mockEndpoints = [
      { id: '1', name: 'Test Endpoint', path: '/api/test', method: 'GET' }
    ];
    mockRepository.findAll.mockResolvedValue({
      data: mockEndpoints,
      pagination: {
        page: 1,
        pageSize: 20,
        totalItems: 1,
        totalPages: 1
      }
    });

    const req = new NextRequest('http://localhost:3000/api/endpoints');
    const response = await GET(req);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toEqual(mockEndpoints);
    expect(data.pagination).toBeDefined();
    expect(mockRepository.findAll).toHaveBeenCalledWith({
      page: undefined,
      pageSize: undefined,
      filters: {
        isActive: undefined,
        method: undefined,
        search: undefined
      },
      sortBy: 'createdAt',
      sortOrder: 'desc'
    });
  });

  test('should handle query parameters correctly', async () => {
    mockRepository.findAll.mockResolvedValue({
      data: [],
      pagination: {
        page: 2,
        pageSize: 10,
        totalItems: 0,
        totalPages: 0
      }
    });

    const req = new NextRequest('http://localhost:3000/api/endpoints?page=2&pageSize=10&method=POST&isActive=true&search=test');
    const response = await GET(req);

    expect(response.status).toBe(200);
    expect(mockRepository.findAll).toHaveBeenCalledWith({
      page: 2,
      pageSize: 10,
      filters: {
        isActive: true,
        method: 'POST',
        search: 'test'
      },
      sortBy: 'createdAt',
      sortOrder: 'desc'
    });
  });

  test('should validate pageSize maximum', async () => {
    const req = new NextRequest('http://localhost:3000/api/endpoints?pageSize=150');
    const response = await GET(req);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /api/endpoints', () => {
  let mockRepository: {
    findByPath: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockRepository = {
      findByPath: vi.fn(),
      create: vi.fn()
    };
    (EndpointRepository as unknown as ReturnType<typeof vi.fn>).mockImplementation(() => mockRepository);
    (validationService.validateJavaScript as ReturnType<typeof vi.fn>).mockResolvedValue([]);
  });

  test('should create a new endpoint with valid data', async () => {
    const newEndpoint = {
      path: '/api/test',
      method: 'GET',
      name: 'Test Endpoint',
      scriptCode: 'return { success: true };',
      timeoutSeconds: 30,
      isActive: true
    };

    const createdEndpoint = {
      id: '123',
      ...newEndpoint,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    mockRepository.findByPath.mockResolvedValue(null);
    mockRepository.create.mockResolvedValue(createdEndpoint);

    const req = new NextRequest('http://localhost:3000/api/endpoints', {
      method: 'POST',
      body: JSON.stringify(newEndpoint)
    });

    const response = await POST(req);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data).toEqual(createdEndpoint);
    expect(mockRepository.findByPath).toHaveBeenCalledWith('/api/test', 'GET');
    expect(validationService.validateJavaScript).toHaveBeenCalledWith('return { success: true };');
    expect(mockRepository.create).toHaveBeenCalledWith(newEndpoint);
  });

  test('should reject duplicate path and method combination', async () => {
    const existingEndpoint = {
      id: '123',
      path: '/api/test',
      method: 'GET',
      name: 'Existing'
    };

    mockRepository.findByPath.mockResolvedValue(existingEndpoint);

    const req = new NextRequest('http://localhost:3000/api/endpoints', {
      method: 'POST',
      body: JSON.stringify({
        path: '/api/test',
        method: 'GET',
        name: 'New Endpoint',
        scriptCode: 'return {};'
      })
    });

    const response = await POST(req);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error.message).toContain('already exists');
    expect(mockRepository.create).not.toHaveBeenCalled();
  });

  test('should reject invalid JavaScript syntax', async () => {
    mockRepository.findByPath.mockResolvedValue(null);
    (validationService.validateJavaScript as ReturnType<typeof vi.fn>).mockResolvedValue([
      'Line 1: Unexpected token',
      'Warning: Script should return a result'
    ]);

    const req = new NextRequest('http://localhost:3000/api/endpoints', {
      method: 'POST',
      body: JSON.stringify({
        path: '/api/test',
        method: 'GET',
        name: 'Invalid Script',
        scriptCode: 'invalid javascript {'
      })
    });

    const response = await POST(req);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error.message).toContain('Invalid JavaScript syntax');
    expect(mockRepository.create).not.toHaveBeenCalled();
  });

  test('should allow warnings but reject errors in JavaScript validation', async () => {
    mockRepository.findByPath.mockResolvedValue(null);
    mockRepository.create.mockResolvedValue({ id: '123' });
    (validationService.validateJavaScript as ReturnType<typeof vi.fn>).mockResolvedValue([
      'Warning: Script should return a result',
      'Warning: Consider adding try-catch'
    ]);

    const req = new NextRequest('http://localhost:3000/api/endpoints', {
      method: 'POST',
      body: JSON.stringify({
        path: '/api/test',
        method: 'GET',
        name: 'Script with Warnings',
        scriptCode: 'console.log("test");'
      })
    });

    const response = await POST(req);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(mockRepository.create).toHaveBeenCalled();
  });

  test('should validate required fields', async () => {
    const req = new NextRequest('http://localhost:3000/api/endpoints', {
      method: 'POST',
      body: JSON.stringify({
        path: '/api/test'
        // Missing required fields
      })
    });

    const response = await POST(req);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('VALIDATION_ERROR');
  });

  test('should validate path format', async () => {
    const req = new NextRequest('http://localhost:3000/api/endpoints', {
      method: 'POST',
      body: JSON.stringify({
        path: 'invalid-path', // Should start with /api/
        method: 'GET',
        name: 'Test',
        scriptCode: 'return {};'
      })
    });

    const response = await POST(req);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('VALIDATION_ERROR');
  });

  test('should validate timeout range', async () => {
    const req = new NextRequest('http://localhost:3000/api/endpoints', {
      method: 'POST',
      body: JSON.stringify({
        path: '/api/test',
        method: 'GET',
        name: 'Test',
        scriptCode: 'return {};',
        timeoutSeconds: 400 // Max is 300
      })
    });

    const response = await POST(req);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('VALIDATION_ERROR');
  });
});