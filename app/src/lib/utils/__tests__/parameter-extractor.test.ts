import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import {
  extractQueryParams,
  extractBodyParams,
  extractPathParams,
  extractHeaders,
  coerceParameterTypes,
  extractParams
} from '../parameter-extractor';

describe('Parameter Extraction', () => {
  describe('extractQueryParams', () => {
    it('should extract simple query parameters', () => {
      const url = new URL('http://localhost/api/test?name=John&age=25');
      const params = extractQueryParams(url);
      
      expect(params).toEqual({
        name: 'John',
        age: '25'
      });
    });

    it('should handle array parameters with [] notation', () => {
      const url = new URL('http://localhost/api/test?ids[]=1&ids[]=2&ids[]=3');
      const params = extractQueryParams(url);
      
      expect(params).toEqual({
        ids: ['1', '2', '3']
      });
    });

    it('should handle multiple values for same key', () => {
      const url = new URL('http://localhost/api/test?tag=foo&tag=bar');
      const params = extractQueryParams(url);
      
      expect(params).toEqual({
        tag: ['foo', 'bar']
      });
    });

    it('should handle URL encoding', () => {
      const url = new URL('http://localhost/api/test?name=John%20Doe&message=Hello%2C%20world!');
      const params = extractQueryParams(url);
      
      expect(params).toEqual({
        name: 'John Doe',
        message: 'Hello, world!'
      });
    });

    it('should handle empty query string', () => {
      const url = new URL('http://localhost/api/test');
      const params = extractQueryParams(url);
      
      expect(params).toEqual({});
    });
  });

  describe('extractBodyParams', () => {
    it('should parse JSON body', async () => {
      const body = { name: 'John', age: 25, active: true };
      const req = new NextRequest('http://localhost/api/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      const params = await extractBodyParams(req);
      expect(params).toEqual(body);
    });

    it('should parse URL-encoded body', async () => {
      const req = new NextRequest('http://localhost/api/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'name=John&age=25&active=true'
      });
      
      const params = await extractBodyParams(req);
      expect(params).toEqual({
        name: 'John',
        age: '25',
        active: 'true'
      });
    });

    it('should handle empty body', async () => {
      const req = new NextRequest('http://localhost/api/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const params = await extractBodyParams(req);
      expect(params).toEqual({});
    });

    it('should return empty object for GET requests', async () => {
      const req = new NextRequest('http://localhost/api/test', {
        method: 'GET'
      });
      
      const params = await extractBodyParams(req);
      expect(params).toEqual({});
    });

    it('should handle array parameters in URL-encoded body', async () => {
      const req = new NextRequest('http://localhost/api/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'ids[]=1&ids[]=2&ids[]=3'
      });
      
      const params = await extractBodyParams(req);
      expect(params).toEqual({
        ids: ['1', '2', '3']
      });
    });
  });

  describe('extractPathParams', () => {
    it('should extract path segments for catch-all routes', () => {
      const params = extractPathParams('/api/execute/users/123/posts', '[...path]');
      
      expect(params).toEqual({
        path: ['users', '123', 'posts']
      });
    });

    it('should handle empty path', () => {
      const params = extractPathParams('/api/execute/', '[...path]');
      
      expect(params).toEqual({
        path: []
      });
    });

    it('should remove /api/execute prefix', () => {
      const params = extractPathParams('/api/execute/test', '[...path]');
      
      expect(params).toEqual({
        path: ['test']
      });
    });
  });

  describe('extractHeaders', () => {
    it('should extract all headers as plain object', () => {
      const req = new NextRequest('http://localhost/api/test', {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer token123',
          'X-Custom-Header': 'custom-value'
        }
      });
      
      const headers = extractHeaders(req);
      
      expect(headers['content-type']).toBe('application/json');
      expect(headers['authorization']).toBe('Bearer token123');
      expect(headers['x-custom-header']).toBe('custom-value');
    });
  });

  describe('type coercion', () => {
    it('should convert numeric strings to numbers', () => {
      const params = {
        age: '25',
        price: '99.99',
        negative: '-42',
        notNumber: 'abc123'
      };
      
      const coerced = coerceParameterTypes(params);
      
      expect(coerced.age).toBe(25);
      expect(coerced.price).toBe(99.99);
      expect(coerced.negative).toBe(-42);
      expect(coerced.notNumber).toBe('abc123');
    });

    it('should parse boolean strings', () => {
      const params = {
        isActive: 'true',
        isDeleted: 'false',
        notBool: 'yes'
      };
      
      const coerced = coerceParameterTypes(params);
      
      expect(coerced.isActive).toBe(true);
      expect(coerced.isDeleted).toBe(false);
      expect(coerced.notBool).toBe('yes');
    });

    it('should detect and parse JSON strings', () => {
      const params = {
        config: '{"key":"value","num":123}',
        array: '[1,2,3]',
        notJson: '{invalid json}'
      };
      
      const coerced = coerceParameterTypes(params);
      
      expect(coerced.config).toEqual({ key: 'value', num: 123 });
      expect(coerced.array).toEqual([1, 2, 3]);
      expect(coerced.notJson).toBe('{invalid json}');
    });

    it('should handle arrays of values', () => {
      const params = {
        ids: ['1', '2', '3'],
        mixed: ['true', '25', 'text', '{"a":1}']
      };
      
      const coerced = coerceParameterTypes(params);
      
      expect(coerced.ids).toEqual([1, 2, 3]);
      expect(coerced.mixed).toEqual([true, 25, 'text', { a: 1 }]);
    });

    it('should preserve empty strings', () => {
      const params = {
        empty: '',
        notEmpty: '0'
      };
      
      const coerced = coerceParameterTypes(params);
      
      expect(coerced.empty).toBe('');
      expect(coerced.notEmpty).toBe(0);
    });
  });

  describe('extractParams (integration)', () => {
    it('should extract and combine all parameter types', async () => {
      const req = new NextRequest('http://localhost/api/execute/users/123?active=true&limit=10', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer token'
        },
        body: JSON.stringify({ name: 'John', age: '25' })
      });
      
      const result = await extractParams(req, ['users', '123']);
      
      // Check individual parameter sources
      expect(result.query).toEqual({
        active: true,
        limit: 10
      });
      
      expect(result.body).toEqual({
        name: 'John',
        age: 25
      });
      
      expect(result.path).toEqual({
        path: ['users', '123']
      });
      
      expect(result.headers['content-type']).toBe('application/json');
      expect(result.headers['authorization']).toBe('Bearer token');
      
      // Check combined parameters (with type coercion)
      expect(result.combined).toEqual({
        active: true,
        limit: 10,
        path: ['users', '123'],
        name: 'John',
        age: 25
      });
    });

    it('should handle parameter precedence (body over query)', async () => {
      const req = new NextRequest('http://localhost/api/test?value=fromQuery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: 'fromBody' })
      });
      
      const result = await extractParams(req);
      
      expect(result.query.value).toBe('fromQuery');
      expect(result.body.value).toBe('fromBody');
      expect(result.combined.value).toBe('fromBody'); // Body takes precedence
    });

    it('should handle complex nested data', async () => {
      const req = new NextRequest('http://localhost/api/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: {
            name: 'John',
            age: '30',
            settings: {
              notifications: 'true',
              theme: 'dark'
            }
          },
          items: ['1', '2', '3']
        })
      });
      
      const result = await extractParams(req);
      
      expect(result.body.user.age).toBe(30);
      expect(result.body.user.settings.notifications).toBe(true);
      expect(result.body.items).toEqual([1, 2, 3]);
    });
  });
});