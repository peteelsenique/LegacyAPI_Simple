import { describe, expect, test, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, PUT, DELETE } from '@/app/api/endpoints/[id]/route';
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

const createContext = (id: string) => ({
  params: Promise.resolve({ id })
});

describe('GET /api/endpoints/[id]', () => {
  let mockRepository: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRepository = {
      findById: vi.fn()
    };
    (EndpointRepository as any).mockImplementation(() => mockRepository);
  });

  test('should return endpoint when found', async () => {
    const mockEndpoint = {
      id: '123',
      name: 'Test Endpoint',
      path: '/api/test',
      method: 'GET'
    };
    mockRepository.findById.mockResolvedValue(mockEndpoint);

    const req = new NextRequest('http://localhost:3000/api/endpoints/123');
    const response = await GET(req, createContext('123'));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toEqual(mockEndpoint);
    expect(mockRepository.findById).toHaveBeenCalledWith('123');
  });

  test('should return 404 when endpoint not found', async () => {
    mockRepository.findById.mockResolvedValue(null);

    const req = new NextRequest('http://localhost:3000/api/endpoints/999');
    const response = await GET(req, createContext('999'));
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('NOT_FOUND');
  });
});

describe('PUT /api/endpoints/[id]', () => {
  let mockRepository: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRepository = {
      findById: vi.fn(),
      findByPath: vi.fn(),
      update: vi.fn()
    };
    (EndpointRepository as any).mockImplementation(() => mockRepository);
    (validationService.validateJavaScript as any).mockResolvedValue([]);
  });

  test('should update endpoint with valid data', async () => {
    const existingEndpoint = {
      id: '123',
      name: 'Old Name',
      path: '/api/test',
      method: 'GET',
      scriptCode: 'return {};'
    };

    const updateData = {
      name: 'New Name',
      description: 'Updated description'
    };

    const updatedEndpoint = {
      ...existingEndpoint,
      ...updateData
    };

    mockRepository.findById.mockResolvedValue(existingEndpoint);
    mockRepository.update.mockResolvedValue(updatedEndpoint);

    const req = new NextRequest('http://localhost:3000/api/endpoints/123', {
      method: 'PUT',
      body: JSON.stringify(updateData)
    });

    const response = await PUT(req, createContext('123'));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toEqual(updatedEndpoint);
    expect(mockRepository.update).toHaveBeenCalledWith('123', updateData);
  });

  test('should return 404 when endpoint not found', async () => {
    mockRepository.findById.mockResolvedValue(null);

    const req = new NextRequest('http://localhost:3000/api/endpoints/999', {
      method: 'PUT',
      body: JSON.stringify({ name: 'New Name' })
    });

    const response = await PUT(req, createContext('999'));
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('NOT_FOUND');
    expect(mockRepository.update).not.toHaveBeenCalled();
  });

  test('should prevent path/method conflicts when updating', async () => {
    const existingEndpoint = {
      id: '123',
      path: '/api/old',
      method: 'GET'
    };

    const conflictingEndpoint = {
      id: '456',
      path: '/api/new',
      method: 'POST'
    };

    mockRepository.findById.mockResolvedValue(existingEndpoint);
    mockRepository.findByPath.mockResolvedValue(conflictingEndpoint);

    const req = new NextRequest('http://localhost:3000/api/endpoints/123', {
      method: 'PUT',
      body: JSON.stringify({
        path: '/api/new',
        method: 'POST'
      })
    });

    const response = await PUT(req, createContext('123'));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error.message).toContain('already exists');
    expect(mockRepository.update).not.toHaveBeenCalled();
  });

  test('should allow updating to same path/method', async () => {
    const existingEndpoint = {
      id: '123',
      path: '/api/test',
      method: 'GET',
      name: 'Old Name'
    };

    const updatedEndpoint = {
      ...existingEndpoint,
      name: 'New Name'
    };

    mockRepository.findById.mockResolvedValue(existingEndpoint);
    mockRepository.findByPath.mockResolvedValue(existingEndpoint);
    mockRepository.update.mockResolvedValue(updatedEndpoint);

    const req = new NextRequest('http://localhost:3000/api/endpoints/123', {
      method: 'PUT',
      body: JSON.stringify({
        path: '/api/test',
        method: 'GET',
        name: 'New Name'
      })
    });

    const response = await PUT(req, createContext('123'));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(mockRepository.update).toHaveBeenCalled();
  });

  test('should validate JavaScript when scriptCode is updated', async () => {
    const existingEndpoint = {
      id: '123',
      scriptCode: 'return {};'
    };

    mockRepository.findById.mockResolvedValue(existingEndpoint);
    (validationService.validateJavaScript as any).mockResolvedValue([
      'Line 1: Syntax error'
    ]);

    const req = new NextRequest('http://localhost:3000/api/endpoints/123', {
      method: 'PUT',
      body: JSON.stringify({
        scriptCode: 'invalid {'
      })
    });

    const response = await PUT(req, createContext('123'));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error.message).toContain('Invalid JavaScript syntax');
    expect(mockRepository.update).not.toHaveBeenCalled();
  });

  test('should skip JavaScript validation when scriptCode not updated', async () => {
    const existingEndpoint = {
      id: '123',
      scriptCode: 'return {};'
    };

    mockRepository.findById.mockResolvedValue(existingEndpoint);
    mockRepository.update.mockResolvedValue(existingEndpoint);

    const req = new NextRequest('http://localhost:3000/api/endpoints/123', {
      method: 'PUT',
      body: JSON.stringify({
        name: 'New Name'
      })
    });

    const response = await PUT(req, createContext('123'));

    expect(response.status).toBe(200);
    expect(validationService.validateJavaScript).not.toHaveBeenCalled();
  });

  test('should handle null description correctly', async () => {
    const existingEndpoint = {
      id: '123',
      description: 'Old description'
    };

    mockRepository.findById.mockResolvedValue(existingEndpoint);
    mockRepository.update.mockResolvedValue({
      ...existingEndpoint,
      description: undefined
    });

    const req = new NextRequest('http://localhost:3000/api/endpoints/123', {
      method: 'PUT',
      body: JSON.stringify({
        description: null
      })
    });

    const response = await PUT(req, createContext('123'));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(mockRepository.update).toHaveBeenCalledWith('123', {
      description: undefined
    });
  });
});

describe('DELETE /api/endpoints/[id]', () => {
  let mockRepository: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRepository = {
      findById: vi.fn(),
      update: vi.fn()
    };
    (EndpointRepository as any).mockImplementation(() => mockRepository);
  });

  test('should soft delete endpoint when found', async () => {
    const existingEndpoint = {
      id: '123',
      name: 'Test Endpoint',
      isActive: true
    };

    mockRepository.findById.mockResolvedValue(existingEndpoint);
    mockRepository.update.mockResolvedValue({
      ...existingEndpoint,
      isActive: false
    });

    const req = new NextRequest('http://localhost:3000/api/endpoints/123');
    const response = await DELETE(req, createContext('123'));

    expect(response.status).toBe(204);
    expect(mockRepository.findById).toHaveBeenCalledWith('123');
    expect(mockRepository.update).toHaveBeenCalledWith('123', { isActive: false });
  });

  test('should return 404 when endpoint not found', async () => {
    mockRepository.findById.mockResolvedValue(null);

    const req = new NextRequest('http://localhost:3000/api/endpoints/999');
    const response = await DELETE(req, createContext('999'));
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('NOT_FOUND');
    expect(mockRepository.update).not.toHaveBeenCalled();
  });

  test('should handle already inactive endpoints', async () => {
    const existingEndpoint = {
      id: '123',
      name: 'Test Endpoint',
      isActive: false
    };

    mockRepository.findById.mockResolvedValue(existingEndpoint);
    mockRepository.update.mockResolvedValue(existingEndpoint);

    const req = new NextRequest('http://localhost:3000/api/endpoints/123');
    const response = await DELETE(req, createContext('123'));

    expect(response.status).toBe(204);
    expect(mockRepository.update).toHaveBeenCalledWith('123', { isActive: false });
  });
});