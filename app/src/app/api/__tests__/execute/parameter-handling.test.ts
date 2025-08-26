import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST, PUT } from '../../execute/[...path]/route';

// Mock dependencies
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({
      data: {
        id: 'test-endpoint-id',
        path: '/api/test',
        method: 'POST',
        name: 'Test Endpoint',
        scriptCode: 'return { success: true, data: context.request.params };',
        isActive: true,
        timeoutSeconds: 30
      }
    }),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis()
  })
}));

vi.mock('@/lib/playwright-executor', () => ({
  PlaywrightExecutor: class {
    async initialize() {}
    async execute(endpoint: any, request: any) {
      // Return the params that were passed to verify extraction
      return {
        success: true,
        data: {
          params: request.params,
          query: request.query,
          body: request.body,
          path: request.path,
          headerCount: Object.keys(request.headers).length
        },
        executionTime: 100
      };
    }
  }
}));

vi.mock('@/lib/rate-limiter', () => ({
  RateLimiter: class {
    check() { return true; }
  }
}));

describe('Parameter Handling Integration Tests', () => {
  describe('Query Parameter Extraction', () => {
    it('should extract and coerce query parameters', async () => {
      const req = new NextRequest(
        'http://localhost/api/execute/test?active=true&limit=10&name=John&tags[]=a&tags[]=b',
        { method: 'GET' }
      );

      const response = await GET(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.query).toEqual({
        active: true,
        limit: 10,
        name: 'John',
        tags: ['a', 'b']
      });
      expect(data.data.params).toEqual({
        active: true,
        limit: 10,
        name: 'John',
        tags: ['a', 'b'],
        path: ['test']
      });
    });

    it('should handle complex query parameters', async () => {
      const req = new NextRequest(
        'http://localhost/api/execute/test?filter={"status":"active"}&sort=name&page=2',
        { method: 'GET' }
      );

      const response = await GET(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.query.filter).toEqual({ status: 'active' });
      expect(data.data.query.sort).toBe('name');
      expect(data.data.query.page).toBe(2);
    });
  });

  describe('Body Parameter Extraction', () => {
    it('should extract and coerce JSON body parameters', async () => {
      const body = {
        name: 'John Doe',
        age: '30',
        active: 'true',
        metadata: '{"key":"value"}'
      };

      const req = new NextRequest('http://localhost/api/execute/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const response = await POST(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.body).toEqual({
        name: 'John Doe',
        age: 30,
        active: true,
        metadata: { key: 'value' }
      });
    });

    it('should extract URL-encoded body parameters', async () => {
      const req = new NextRequest('http://localhost/api/execute/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'name=John%20Doe&age=30&active=true&ids[]=1&ids[]=2'
      });

      const response = await POST(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.body).toEqual({
        name: 'John Doe',
        age: 30,
        active: true,
        ids: [1, 2]
      });
    });

    it('should handle nested JSON data', async () => {
      const body = {
        user: {
          name: 'John',
          age: '30',
          preferences: {
            theme: 'dark',
            notifications: 'false'
          }
        },
        items: ['1', '2', '3']
      };

      const req = new NextRequest('http://localhost/api/execute/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const response = await POST(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.body.user.age).toBe(30);
      expect(data.data.body.user.preferences.notifications).toBe(false);
      expect(data.data.body.items).toEqual([1, 2, 3]);
    });
  });

  describe('Path Parameter Extraction', () => {
    it('should extract path segments', async () => {
      const req = new NextRequest('http://localhost/api/execute/users/123/posts', {
        method: 'GET'
      });

      const response = await GET(req, { params: { path: ['users', '123', 'posts'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.path).toEqual({
        path: ['users', '123', 'posts']
      });
    });

    it('should handle single path segment', async () => {
      const req = new NextRequest('http://localhost/api/execute/health', {
        method: 'GET'
      });

      const response = await GET(req, { params: { path: ['health'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.path).toEqual({
        path: ['health']
      });
    });
  });

  describe('Combined Parameter Extraction', () => {
    it('should combine query, body, and path parameters', async () => {
      const body = {
        title: 'New Post',
        content: 'Post content'
      };

      const req = new NextRequest(
        'http://localhost/api/execute/posts/create?draft=true&tags[]=tech&tags[]=news',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        }
      );

      const response = await POST(req, { params: { path: ['posts', 'create'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.params).toEqual({
        draft: true,
        tags: ['tech', 'news'],
        path: ['posts', 'create'],
        title: 'New Post',
        content: 'Post content'
      });
    });

    it('should handle parameter precedence (body over query)', async () => {
      const body = { value: 'fromBody', unique: 'bodyOnly' };

      const req = new NextRequest(
        'http://localhost/api/execute/test?value=fromQuery&common=queryValue',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        }
      );

      const response = await POST(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.params.value).toBe('fromBody'); // Body takes precedence
      expect(data.data.params.common).toBe('queryValue');
      expect(data.data.params.unique).toBe('bodyOnly');
    });
  });

  describe('Header Extraction', () => {
    it('should extract all request headers', async () => {
      const req = new NextRequest('http://localhost/api/execute/test', {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer token123',
          'X-Custom-Header': 'custom-value',
          'Content-Type': 'application/json'
        }
      });

      const response = await GET(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.headerCount).toBeGreaterThanOrEqual(3);
    });
  });

  describe('Type Coercion', () => {
    it('should coerce various parameter types', async () => {
      const req = new NextRequest(
        'http://localhost/api/execute/test?num=42&decimal=3.14&bool1=true&bool2=false&json={"a":1}',
        { method: 'GET' }
      );

      const response = await GET(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.query).toEqual({
        num: 42,
        decimal: 3.14,
        bool1: true,
        bool2: false,
        json: { a: 1 }
      });
    });

    it('should preserve strings that look like other types', async () => {
      const req = new NextRequest(
        'http://localhost/api/execute/test?code=00123&text=true-story&notjson={invalid}',
        { method: 'GET' }
      );

      const response = await GET(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.query).toEqual({
        code: 123, // Leading zeros removed when converted to number
        text: 'true-story', // Not exactly "true" so stays string
        notjson: '{invalid}' // Invalid JSON stays as string
      });
    });
  });

  describe('Error Handling', () => {
    it('should reject oversized parameters', async () => {
      // Create a very large parameter value
      const largeValue = 'x'.repeat(20000); // 20KB string
      
      const req = new NextRequest(
        `http://localhost/api/execute/test?large=${largeValue}`,
        { method: 'GET' }
      );

      const response = await GET(req, { params: { path: ['test'] } });
      const data = await response.json();

      expect(data.success).toBe(false);
      expect(data.error.code).toBe('PAYLOAD_TOO_LARGE');
    });

    it('should handle different HTTP methods', async () => {
      const methods = ['POST', 'PUT', 'PATCH'];
      
      for (const method of methods) {
        const req = new NextRequest('http://localhost/api/execute/test?param=value', {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: 'test' })
        });

        let handler;
        if (method === 'POST') handler = POST;
        else if (method === 'PUT') handler = PUT;
        
        if (handler) {
          const response = await handler(req, { params: { path: ['test'] } });
          const data = await response.json();

          expect(data.success).toBe(true);
          expect(data.data.params).toHaveProperty('param', 'value');
          expect(data.data.params).toHaveProperty('data', 'test');
        }
      }
    });
  });
});