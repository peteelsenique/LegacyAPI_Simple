import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LogsService } from '@/lib/services/logs.service';
import type { ExecutionLog, LogFilters } from '@/../../packages/shared/src/types/logs.types';

// Mock fetch globally
global.fetch = vi.fn();

describe('LogsService', () => {
  let service: LogsService;

  beforeEach(() => {
    service = new LogsService();
    vi.clearAllMocks();
  });

  describe('fetchLogs', () => {
    it('should construct API call with filters', async () => {
      const filters: LogFilters = {
        page: 2,
        limit: 25,
        endpointId: 'test-id',
        status: ['success', 'failed'],
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        search: 'error',
      };

      const mockResponse = {
        success: true,
        data: {
          items: [],
          pagination: {
            page: 2,
            limit: 25,
            total: 100,
            totalPages: 4,
          },
        },
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      await service.fetchLogs(filters);

      const fetchCall = (global.fetch as any).mock.calls[0];
      const url = fetchCall[0];
      
      expect(url).toContain('page=2');
      expect(url).toContain('limit=25');
      expect(url).toContain('endpointId=test-id');
      expect(url).toContain('status=success%2Cfailed');
      expect(url).toContain('search=error');
    });

    it('should handle error responses', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Internal Server Error',
        json: async () => ({ error: 'Database error' }),
      });

      await expect(service.fetchLogs()).rejects.toThrow('Database error');
    });

    it('should transform dates in response', async () => {
      const mockLog: Partial<ExecutionLog> = {
        id: '1',
        createdAt: '2024-01-01T00:00:00Z' as any, // Will be string from API
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            items: [mockLog],
            pagination: {
              page: 1,
              limit: 50,
              total: 1,
              totalPages: 1,
            },
          },
        }),
      });

      const result = await service.fetchLogs();
      expect(result.items[0].createdAt).toBeInstanceOf(Date);
    });
  });

  describe('exportLogsToCSV', () => {
    it('should generate CSV with headers and data', async () => {
      const mockLogs: ExecutionLog[] = [
        {
          id: '1',
          endpointId: 'ep1',
          endpointPath: '/api/test',
          method: 'GET',
          status: 'success',
          requestData: { test: 'value' },
          responseData: { result: 'ok' },
          errorMessage: null,
          errorCode: null,
          durationMs: 123,
          consoleLogs: [],
          createdAt: new Date('2024-01-01'),
        },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            items: mockLogs,
            pagination: {
              page: 1,
              limit: 100,
              total: 1,
              totalPages: 1,
            },
          },
        }),
      });

      const csv = await service.exportLogsToCSV();
      
      expect(csv).toContain('Timestamp,Endpoint,Method,Status,Duration (ms)');
      expect(csv).toContain('/api/test');
      expect(csv).toContain('GET');
      expect(csv).toContain('success');
      expect(csv).toContain('123');
    });

    it('should escape quotes in CSV data', async () => {
      const mockLogs: ExecutionLog[] = [
        {
          id: '1',
          endpointId: 'ep1',
          endpointPath: '/api/test',
          method: 'POST',
          status: 'failed',
          requestData: {},
          responseData: null,
          errorMessage: 'Error with "quotes" in message',
          errorCode: 'ERR_TEST',
          durationMs: 456,
          consoleLogs: [],
          createdAt: new Date('2024-01-01'),
        },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            items: mockLogs,
            pagination: {
              page: 1,
              limit: 100,
              total: 1,
              totalPages: 1,
            },
          },
        }),
      });

      const csv = await service.exportLogsToCSV();
      expect(csv).toContain('Error with ""quotes"" in message');
    });

    it('should return empty string for no logs', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            items: [],
            pagination: {
              page: 1,
              limit: 100,
              total: 0,
              totalPages: 0,
            },
          },
        }),
      });

      const csv = await service.exportLogsToCSV();
      expect(csv).toBe('');
    });
  });

  describe('retryFetchLogs', () => {
    it('should retry on failure with exponential backoff', async () => {
      let attempts = 0;
      (global.fetch as any).mockImplementation(() => {
        attempts++;
        if (attempts < 3) {
          return Promise.reject(new Error('Network error'));
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              items: [],
              pagination: {
                page: 1,
                limit: 50,
                total: 0,
                totalPages: 0,
              },
            },
          }),
        });
      });

      const result = await service.retryFetchLogs({}, 3, 10);
      
      expect(attempts).toBe(3);
      expect(result).toBeDefined();
    });

    it('should throw after max retries', async () => {
      (global.fetch as any).mockRejectedValue(new Error('Persistent error'));

      await expect(
        service.retryFetchLogs({}, 2, 10)
      ).rejects.toThrow('Persistent error');

      expect((global.fetch as any).mock.calls.length).toBe(2);
    });
  });
});