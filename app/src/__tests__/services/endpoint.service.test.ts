import { describe, it, expect, vi, beforeEach } from 'vitest';
import { endpointService } from '@/services/endpoint.service';
import { apiClient } from '@/lib/api-client';
import type { TestEndpointRequest, TestResult, TestExample, Endpoint } from '@legacyapi/shared';

// Mock the api client
vi.mock('@/lib/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('EndpointService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('testEndpoint', () => {
    it('should send test request and return result', async () => {
      const testRequest: TestEndpointRequest = {
        scriptCode: 'console.log("test");',
        timeoutSeconds: 30,
        testData: {
          params: { id: '123' },
          body: { name: 'Test' },
          headers: { 'X-Test': 'value' },
        },
      };

      const expectedResult: TestResult = {
        status: 'success',
        responseData: { message: 'Test passed' },
        durationMs: 100,
        consoleLogs: ['test'],
        httpStatus: 200,
      };

      vi.mocked(apiClient.post).mockResolvedValueOnce(expectedResult);

      const result = await endpointService.testEndpoint(testRequest);

      expect(apiClient.post).toHaveBeenCalledWith('/endpoints/test', testRequest);
      expect(result).toEqual(expectedResult);
    });

    it('should handle test execution failure', async () => {
      const testRequest: TestEndpointRequest = {
        scriptCode: 'invalid code',
        timeoutSeconds: 30,
        testData: {
          params: {},
          body: {},
          headers: {},
        },
      };

      const errorResult: TestResult = {
        status: 'failed',
        errorMessage: 'Syntax error',
        errorCode: 'SYNTAX_ERROR',
        durationMs: 0,
        consoleLogs: [],
      };

      vi.mocked(apiClient.post).mockResolvedValueOnce(errorResult);

      const result = await endpointService.testEndpoint(testRequest);

      expect(result).toEqual(errorResult);
      expect(result.status).toBe('failed');
    });
  });

  describe('saveTestExample', () => {
    it('should save test example to endpoint', async () => {
      const endpointId = 'endpoint-123';
      const existingEndpoint: Endpoint = {
        id: endpointId,
        path: '/api/test',
        method: 'GET',
        name: 'Test Endpoint',
        scriptCode: 'console.log("test");',
        timeoutSeconds: 30,
        isActive: true,
        executionCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        testExamples: [],
      };

      const newExample: TestExample = {
        id: 'example-1',
        name: 'Test Example',
        description: 'Example description',
        testData: {
          params: { id: '123' },
          body: { name: 'Test' },
          headers: { 'X-Test': 'value' },
        },
        expectedStatus: 200,
        createdAt: new Date().toISOString(),
      };

      const updatedEndpoint: Endpoint = {
        ...existingEndpoint,
        testExamples: [newExample],
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce(existingEndpoint);
      vi.mocked(apiClient.put).mockResolvedValueOnce(updatedEndpoint);

      const result = await endpointService.saveTestExample(endpointId, newExample);

      expect(apiClient.get).toHaveBeenCalledWith(`/endpoints/${endpointId}`);
      expect(apiClient.put).toHaveBeenCalledWith(
        `/endpoints/${endpointId}`,
        { testExamples: [newExample] }
      );
      expect(result).toEqual(updatedEndpoint);
    });

    it('should throw error when max examples reached', async () => {
      const endpointId = 'endpoint-123';
      const examples: TestExample[] = Array(5).fill(null).map((_, i) => ({
        id: `example-${i}`,
        name: `Example ${i}`,
        testData: { params: {}, body: {}, headers: {} },
        createdAt: new Date().toISOString(),
      }));

      const existingEndpoint: Endpoint = {
        id: endpointId,
        path: '/api/test',
        method: 'GET',
        name: 'Test Endpoint',
        scriptCode: 'console.log("test");',
        timeoutSeconds: 30,
        isActive: true,
        executionCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        testExamples: examples,
      };

      const newExample: TestExample = {
        id: 'example-new',
        name: 'New Example',
        testData: { params: {}, body: {}, headers: {} },
        createdAt: new Date().toISOString(),
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce(existingEndpoint);

      await expect(
        endpointService.saveTestExample(endpointId, newExample)
      ).rejects.toThrow('Maximum of 5 test examples allowed per endpoint');

      expect(apiClient.put).not.toHaveBeenCalled();
    });
  });

  describe('deleteTestExample', () => {
    it('should remove test example from endpoint', async () => {
      const endpointId = 'endpoint-123';
      const examples: TestExample[] = [
        {
          id: 'example-1',
          name: 'Example 1',
          testData: { params: {}, body: {}, headers: {} },
          createdAt: new Date().toISOString(),
        },
        {
          id: 'example-2',
          name: 'Example 2',
          testData: { params: {}, body: {}, headers: {} },
          createdAt: new Date().toISOString(),
        },
      ];

      const existingEndpoint: Endpoint = {
        id: endpointId,
        path: '/api/test',
        method: 'GET',
        name: 'Test Endpoint',
        scriptCode: 'console.log("test");',
        timeoutSeconds: 30,
        isActive: true,
        executionCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        testExamples: examples,
      };

      const updatedEndpoint: Endpoint = {
        ...existingEndpoint,
        testExamples: [examples[1]], // Only example-2 remains
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce(existingEndpoint);
      vi.mocked(apiClient.put).mockResolvedValueOnce(updatedEndpoint);

      const result = await endpointService.deleteTestExample(endpointId, 'example-1');

      expect(apiClient.get).toHaveBeenCalledWith(`/endpoints/${endpointId}`);
      expect(apiClient.put).toHaveBeenCalledWith(
        `/endpoints/${endpointId}`,
        { testExamples: [examples[1]] }
      );
      expect(result).toEqual(updatedEndpoint);
      expect(result.testExamples).toHaveLength(1);
      expect(result.testExamples![0].id).toBe('example-2');
    });

    it('should handle deleting non-existent example', async () => {
      const endpointId = 'endpoint-123';
      const examples: TestExample[] = [
        {
          id: 'example-1',
          name: 'Example 1',
          testData: { params: {}, body: {}, headers: {} },
          createdAt: new Date().toISOString(),
        },
      ];

      const existingEndpoint: Endpoint = {
        id: endpointId,
        path: '/api/test',
        method: 'GET',
        name: 'Test Endpoint',
        scriptCode: 'console.log("test");',
        timeoutSeconds: 30,
        isActive: true,
        executionCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        testExamples: examples,
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce(existingEndpoint);
      vi.mocked(apiClient.put).mockResolvedValueOnce(existingEndpoint);

      const result = await endpointService.deleteTestExample(endpointId, 'non-existent');

      expect(apiClient.put).toHaveBeenCalledWith(
        `/endpoints/${endpointId}`,
        { testExamples: examples } // No change
      );
      expect(result.testExamples).toHaveLength(1);
    });
  });

  describe('legacy testExecute method', () => {
    it('should maintain backward compatibility', async () => {
      const script = 'console.log("legacy");';
      const testData = { params: { id: '456' } };

      const expectedResult = {
        success: true,
        data: { message: 'Legacy test' },
        logs: ['legacy'],
      };

      vi.mocked(apiClient.post).mockResolvedValueOnce(expectedResult);

      const result = await endpointService.testExecute(script, testData);

      expect(apiClient.post).toHaveBeenCalledWith('/endpoints/test', {
        script,
        testData,
      });
      expect(result).toEqual(expectedResult);
    });
  });
});