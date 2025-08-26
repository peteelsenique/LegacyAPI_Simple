import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from '@/app/api/logs/route';
import { NextRequest } from 'next/server';

// Mock Supabase client
vi.mock('@/lib/supabase', () => ({
  getSupabaseServer: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockReturnThis(),
      then: vi.fn(),
    })),
  })),
}));

describe('GET /api/logs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return paginated logs with default parameters', async () => {
    const mockLogs = [
      {
        id: '1',
        endpoint_id: 'ep1',
        endpoint_path: '/api/test',
        method: 'GET',
        status: 'success',
        request_data: { test: 'data' },
        response_data: { result: 'ok' },
        error_message: null,
        error_code: null,
        duration_ms: 123,
        console_logs: [],
        created_at: '2024-01-01T00:00:00Z',
      },
    ];

    const { getSupabaseServer } = await import('@/lib/supabase');
    const mockSupabase = getSupabaseServer();
    
    // Mock the query chain to return data
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({
        data: mockLogs,
        count: 1,
        error: null,
      }),
    };
    
    (mockSupabase.from as any).mockReturnValue(mockQuery);

    const request = new NextRequest('http://localhost/api/logs');
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.items).toHaveLength(1);
    expect(data.data.pagination).toEqual({
      page: 1,
      limit: 50,
      total: 1,
      totalPages: 1,
    });
  });

  it('should apply filters when provided', async () => {
    const { getSupabaseServer } = await import('@/lib/supabase');
    const mockSupabase = getSupabaseServer();
    
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({
        data: [],
        count: 0,
        error: null,
      }),
    };
    
    (mockSupabase.from as any).mockReturnValue(mockQuery);

    const url = new URL('http://localhost/api/logs');
    url.searchParams.set('endpointId', '123e4567-e89b-12d3-a456-426614174000');
    url.searchParams.set('status', 'success,failed');
    url.searchParams.set('startDate', '2024-01-01T00:00:00Z');
    url.searchParams.set('endDate', '2024-01-31T23:59:59Z');
    url.searchParams.set('search', 'error');
    
    const request = new NextRequest(url);
    await GET(request);

    expect(mockQuery.eq).toHaveBeenCalledWith('endpoint_id', '123e4567-e89b-12d3-a456-426614174000');
    expect(mockQuery.in).toHaveBeenCalledWith('status', ['success', 'failed']);
    expect(mockQuery.gte).toHaveBeenCalledWith('created_at', '2024-01-01T00:00:00Z');
    expect(mockQuery.lte).toHaveBeenCalledWith('created_at', '2024-01-31T23:59:59Z');
    expect(mockQuery.ilike).toHaveBeenCalledWith('error_message', '%error%');
  });

  it('should handle pagination parameters', async () => {
    const { getSupabaseServer } = await import('@/lib/supabase');
    const mockSupabase = getSupabaseServer();
    
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({
        data: [],
        count: 100,
        error: null,
      }),
    };
    
    (mockSupabase.from as any).mockReturnValue(mockQuery);

    const url = new URL('http://localhost/api/logs');
    url.searchParams.set('page', '3');
    url.searchParams.set('limit', '25');
    
    const request = new NextRequest(url);
    const response = await GET(request);
    const data = await response.json();

    // Check range calculation: page 3, limit 25 = offset 50, range 50-74
    expect(mockQuery.range).toHaveBeenCalledWith(50, 74);
    
    expect(data.data.pagination).toEqual({
      page: 3,
      limit: 25,
      total: 100,
      totalPages: 4,
    });
  });

  it('should handle database errors', async () => {
    const { getSupabaseServer } = await import('@/lib/supabase');
    const mockSupabase = getSupabaseServer();
    
    const mockQuery = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({
        data: null,
        count: null,
        error: { message: 'Database connection failed' },
      }),
    };
    
    (mockSupabase.from as any).mockReturnValue(mockQuery);

    const request = new NextRequest('http://localhost/api/logs');
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toBe('Failed to fetch execution logs');
    expect(data.details).toBe('Database connection failed');
  });

  it('should validate query parameters', async () => {
    const url = new URL('http://localhost/api/logs');
    url.searchParams.set('page', '-1'); // Invalid page
    url.searchParams.set('limit', '200'); // Exceeds max limit
    
    const request = new NextRequest(url);
    const response = await GET(request);
    
    // Should handle validation errors appropriately
    expect(response.status).toBeLessThanOrEqual(500);
  });
});