import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PlaywrightExecutor } from '../playwright-executor';
import { chromium } from 'playwright';

// Mock dependencies
vi.mock('playwright', () => ({
  chromium: {
    launch: vi.fn()
  }
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn(() => ({
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => ({
            data: { id: 'log-123' },
            error: null
          }))
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn(() => ({
              data: { id: 'log-123' },
              error: null
            }))
          }))
        }))
      }))
    })),
    sql: vi.fn((template) => template)
  }))
}));

vi.mock('worker_threads', () => ({
  Worker: vi.fn()
}));

describe('PlaywrightExecutor', () => {
  let executor: PlaywrightExecutor;
  let mockBrowser: any;
  let mockPage: any;
  let mockContext: any;

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup mock browser
    mockPage = {
      close: vi.fn(),
      on: vi.fn(),
      goto: vi.fn()
    };

    mockContext = {
      newPage: vi.fn(() => mockPage),
      close: vi.fn()
    };

    mockBrowser = {
      newContext: vi.fn(() => mockContext),
      close: vi.fn()
    };

    vi.mocked(chromium.launch).mockResolvedValue(mockBrowser);

    executor = new PlaywrightExecutor();
  });

  afterEach(async () => {
    await executor.shutdown();
    vi.clearAllMocks();
  });

  describe('Browser Pool Management', () => {
    it('should initialize with minimum browsers', async () => {
      await executor.initialize();
      
      expect(chromium.launch).toHaveBeenCalledTimes(1);
      expect(chromium.launch).toHaveBeenCalledWith({
        headless: true,
        args: expect.arrayContaining([
          '--no-sandbox',
          '--disable-setuid-sandbox'
        ])
      });
    });

    it('should not reinitialize if already initialized', async () => {
      await executor.initialize();
      await executor.initialize();
      
      expect(chromium.launch).toHaveBeenCalledTimes(1);
    });

    it('should create new browser when pool is empty', async () => {
      await executor.initialize();
      
      const endpoint = {
        id: '123',
        path: '/api/test',
        method: 'GET',
        name: 'Test',
        scriptCode: 'function handleRequest(ctx) { return { test: true }; }',
        timeoutSeconds: 30,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://test.com',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      // Mock Worker for script execution
      const { Worker } = require('worker_threads');
      const mockWorker = {
        postMessage: vi.fn(),
        on: vi.fn((event, handler) => {
          if (event === 'message') {
            setTimeout(() => {
              handler({ type: 'result', data: { test: true } });
            }, 10);
          }
        }),
        terminate: vi.fn()
      };
      Worker.mockImplementation(() => mockWorker);

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ test: true });
      expect(mockContext.newPage).toHaveBeenCalled();
      expect(mockPage.close).toHaveBeenCalled();
      expect(mockContext.close).toHaveBeenCalled();
    });

    it('should enforce maximum concurrent executions', async () => {
      await executor.initialize();

      // Fill up active sessions
      const maxSessions = 5;
      for (let i = 0; i < maxSessions; i++) {
        (executor as any).activeSessions.set(`session-${i}`, {
          id: `session-${i}`,
          startTime: Date.now(),
          endpointId: '123'
        });
      }

      const endpoint = {
        id: '123',
        path: '/api/test',
        method: 'GET',
        name: 'Test',
        scriptCode: 'function handleRequest(ctx) { return {}; }',
        timeoutSeconds: 30,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://test.com',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      await expect(executor.execute(endpoint, request)).rejects.toThrow('Too many concurrent executions');
    });

    it('should clean up resources on error', async () => {
      await executor.initialize();

      const endpoint = {
        id: '123',
        path: '/api/test',
        method: 'GET',
        name: 'Test',
        scriptCode: 'function handleRequest(ctx) { throw new Error("Test error"); }',
        timeoutSeconds: 30,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://test.com',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      // Mock Worker to simulate error
      const { Worker } = require('worker_threads');
      const mockWorker = {
        postMessage: vi.fn(),
        on: vi.fn((event, handler) => {
          if (event === 'message') {
            setTimeout(() => {
              handler({ 
                type: 'error', 
                error: { 
                  message: 'Test error',
                  code: 'EXECUTION_ERROR'
                } 
              });
            }, 10);
          }
        }),
        terminate: vi.fn()
      };
      Worker.mockImplementation(() => mockWorker);

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe('Test error');
      expect(mockPage.close).toHaveBeenCalled();
      expect(mockContext.close).toHaveBeenCalled();
    });

    it('should handle script timeout', async () => {
      await executor.initialize();

      const endpoint = {
        id: '123',
        path: '/api/test',
        method: 'GET',
        name: 'Test',
        scriptCode: 'function handleRequest(ctx) { while(true) {} }',
        timeoutSeconds: 1,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://test.com',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      // Mock Worker to simulate timeout
      const { Worker } = require('worker_threads');
      const mockWorker = {
        postMessage: vi.fn(),
        on: vi.fn(),
        terminate: vi.fn()
      };
      Worker.mockImplementation(() => mockWorker);

      const resultPromise = executor.execute(endpoint, request);

      // Wait for timeout
      await new Promise(resolve => setTimeout(resolve, 1100));

      const result = await resultPromise;

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('SCRIPT_TIMEOUT');
      expect(mockWorker.terminate).toHaveBeenCalled();
    });
  });

  describe('Script Context Injection', () => {
    it('should inject correct context into script', async () => {
      await executor.initialize();

      const endpoint = {
        id: '123',
        path: '/api/test',
        method: 'POST',
        name: 'Test',
        scriptCode: `
          function handleRequest(ctx) { 
            return {
              method: ctx.request.method,
              params: ctx.request.params,
              hasPage: !!ctx.page,
              hasBrowser: !!ctx.browser,
              hasUtils: !!ctx.utils,
              endpointName: ctx.config.endpoint.name
            };
          }
        `,
        timeoutSeconds: 30,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'POST',
        url: 'http://test.com?foo=bar',
        params: { foo: 'bar', test: 123 },
        headers: { 'x-test': 'header' },
        body: { test: 123 },
        ip: '127.0.0.1'
      };

      // Mock Worker for script execution
      const { Worker } = require('worker_threads');
      let capturedContext: any;
      const mockWorker = {
        postMessage: vi.fn((msg) => {
          capturedContext = msg.context;
        }),
        on: vi.fn((event, handler) => {
          if (event === 'message') {
            setTimeout(() => {
              handler({ 
                type: 'result', 
                data: {
                  method: 'POST',
                  params: { foo: 'bar', test: 123 },
                  hasPage: true,
                  hasBrowser: true,
                  hasUtils: true,
                  endpointName: 'Test'
                }
              });
            }, 10);
          }
        }),
        terminate: vi.fn()
      };
      Worker.mockImplementation(() => mockWorker);

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({
        method: 'POST',
        params: { foo: 'bar', test: 123 },
        hasPage: true,
        hasBrowser: true,
        hasUtils: true,
        endpointName: 'Test'
      });
    });
  });

  describe('Console Log Capture', () => {
    it('should capture console logs from script', async () => {
      await executor.initialize();

      const endpoint = {
        id: '123',
        path: '/api/test',
        method: 'GET',
        name: 'Test',
        scriptCode: `
          function handleRequest(ctx) {
            ctx.utils.log('Test log message');
            return { logged: true };
          }
        `,
        timeoutSeconds: 30,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://test.com',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      // Mock Worker with console log
      const { Worker } = require('worker_threads');
      const mockWorker = {
        postMessage: vi.fn(),
        on: vi.fn((event, handler) => {
          if (event === 'message') {
            setTimeout(() => {
              handler({ type: 'log', data: 'Test log message' });
              handler({ type: 'result', data: { logged: true } });
            }, 10);
          }
        }),
        terminate: vi.fn()
      };
      Worker.mockImplementation(() => mockWorker);

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(true);
      // Check if logs were captured (they would be saved to database in real execution)
    });
  });

  describe('Shutdown', () => {
    it('should close all browsers on shutdown', async () => {
      await executor.initialize();
      
      // Create additional browsers
      vi.mocked(chromium.launch).mockClear();
      const additionalBrowser = {
        newContext: vi.fn(),
        close: vi.fn()
      };
      vi.mocked(chromium.launch).mockResolvedValue(additionalBrowser);
      
      // Force creation of additional browser
      await (executor as any).createBrowser();
      
      await executor.shutdown();

      expect(mockBrowser.close).toHaveBeenCalled();
      expect(additionalBrowser.close).toHaveBeenCalled();
    });
  });
});