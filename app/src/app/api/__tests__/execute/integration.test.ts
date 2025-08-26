import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@/lib/supabase/client';
import { PlaywrightExecutor } from '@/lib/playwright-executor';

describe('Script Execution Engine Integration Tests', () => {
  let executor: PlaywrightExecutor;
  let supabase: ReturnType<typeof createClient>;
  let testEndpointId: string;

  beforeAll(async () => {
    executor = new PlaywrightExecutor();
    await executor.initialize();
    supabase = createClient();

    // Create a test endpoint
    const { data, error } = await supabase
      .from('endpoints')
      .insert({
        path: '/api/test-execution',
        method: 'GET',
        name: 'Test Execution Endpoint',
        scriptCode: `
          function handleRequest(context) {
            const { request, utils, config } = context;
            
            // Test context injection
            if (!request || !utils || !config) {
              throw new Error('Context not properly injected');
            }
            
            // Test parameter extraction
            const name = request.params.name || 'World';
            
            // Test utility functions
            utils.log('Test log message');
            
            return {
              message: \`Hello, \${name}!\`,
              method: request.method,
              timeout: config.timeout,
              endpointName: config.endpoint.name
            };
          }
        `,
        timeoutSeconds: 10,
        isActive: true
      })
      .select()
      .single();

    if (error) throw error;
    testEndpointId = data.id;
  });

  afterAll(async () => {
    await executor.shutdown();

    // Clean up test endpoint
    if (testEndpointId) {
      await supabase
        .from('endpoints')
        .delete()
        .eq('id', testEndpointId);
    }
  });

  describe('Context Injection', () => {
    it('should inject all required context properties', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/test-execution',
        method: 'GET' as const,
        name: 'Test Execution Endpoint',
        scriptCode: `
          function handleRequest(context) {
            return {
              hasRequest: !!context.request,
              hasPage: !!context.page,
              hasBrowser: !!context.browser,
              hasUtils: !!context.utils,
              hasConfig: !!context.config
            };
          }
        `,
        timeoutSeconds: 10,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://localhost:3000/api/test',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        hasRequest: true,
        hasPage: true,
        hasBrowser: true,
        hasUtils: true,
        hasConfig: true
      });
    });

    it('should properly extract and merge parameters', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/test',
        method: 'POST' as const,
        name: 'Test Endpoint',
        scriptCode: `
          function handleRequest(context) {
            return {
              params: context.request.params
            };
          }
        `,
        timeoutSeconds: 10,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'POST',
        url: 'http://localhost:3000/api/test?query=value',
        params: { query: 'value', body: 'data' },
        headers: {},
        body: { body: 'data' },
        ip: '127.0.0.1'
      };

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(true);
      expect(result.data.params).toEqual({
        query: 'value',
        body: 'data'
      });
    });
  });

  describe('Timeout Enforcement', () => {
    it('should timeout long-running scripts', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/timeout',
        method: 'GET' as const,
        name: 'Timeout Test',
        scriptCode: `
          function handleRequest(context) {
            // Infinite loop
            while (true) {
              // Do nothing
            }
          }
        `,
        timeoutSeconds: 1,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://localhost:3000/api/timeout',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('SCRIPT_TIMEOUT');
      expect(result.error?.message).toContain('timed out');
    });
  });

  describe('Error Handling', () => {
    it('should capture and format script errors', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/error',
        method: 'GET' as const,
        name: 'Error Test',
        scriptCode: `
          function handleRequest(context) {
            throw new Error('Test error message');
          }
        `,
        timeoutSeconds: 10,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://localhost:3000/api/error',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe('Test error message');
      expect(result.error?.code).toBe('SCRIPT_ERROR');
    });

    it('should handle missing handleRequest function', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/missing',
        method: 'GET' as const,
        name: 'Missing Function Test',
        scriptCode: `
          // No handleRequest function defined
          const someVar = 123;
        `,
        timeoutSeconds: 10,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://localhost:3000/api/missing',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(false);
      expect(result.error?.message).toContain('handleRequest function not defined');
    });
  });

  describe('Concurrent Execution Management', () => {
    it('should enforce maximum concurrent executions', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/concurrent',
        method: 'GET' as const,
        name: 'Concurrent Test',
        scriptCode: `
          async function handleRequest(context) {
            await context.utils.sleep(100);
            return { done: true };
          }
        `,
        timeoutSeconds: 10,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://localhost:3000/api/concurrent',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      // Start max concurrent executions
      const promises = [];
      for (let i = 0; i < 5; i++) {
        promises.push(executor.execute(endpoint, request));
      }

      // Try to start one more (should fail)
      const extraPromise = executor.execute(endpoint, request);
      
      // Check that the extra execution fails with rate limit error
      await expect(extraPromise).rejects.toThrow('Too many concurrent executions');

      // Wait for all valid executions to complete
      const results = await Promise.all(promises);
      results.forEach(result => {
        expect(result.success).toBe(true);
      });
    });
  });

  describe('Browser Pool Management', () => {
    it('should reuse browsers from pool', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/pool',
        method: 'GET' as const,
        name: 'Pool Test',
        scriptCode: `
          function handleRequest(context) {
            return { executed: true };
          }
        `,
        timeoutSeconds: 10,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://localhost:3000/api/pool',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      // Execute multiple times sequentially
      const results = [];
      for (let i = 0; i < 3; i++) {
        const result = await executor.execute(endpoint, request);
        results.push(result);
      }

      // All should succeed
      results.forEach(result => {
        expect(result.success).toBe(true);
        expect(result.data).toEqual({ executed: true });
      });

      // Browser pool should still be active
      expect(executor['browserPool'].length).toBeGreaterThanOrEqual(1);
      expect(executor['browserPool'].length).toBeLessThanOrEqual(5);
    });
  });

  describe('Console Log Capture', () => {
    it('should capture console.log messages', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/logs',
        method: 'GET' as const,
        name: 'Logs Test',
        scriptCode: `
          function handleRequest(context) {
            console.log('Test log message');
            console.error('Test error message');
            console.warn('Test warning message');
            context.utils.log('Utils log message');
            return { logged: true };
          }
        `,
        timeoutSeconds: 10,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://localhost:3000/api/logs',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(true);
      
      // Check if logs were captured in execution log
      const { data: logs } = await supabase
        .from('execution_logs')
        .select('console_logs')
        .eq('endpoint_id', testEndpointId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (logs?.console_logs) {
        expect(logs.console_logs).toContain('Test log message');
        expect(logs.console_logs).toContain('[error] Test error message');
        expect(logs.console_logs).toContain('[warn] Test warning message');
        expect(logs.console_logs).toContain('Utils log message');
      }
    });
  });

  describe('Script Sandbox Security', () => {
    it('should prevent access to Node.js modules', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/security',
        method: 'GET' as const,
        name: 'Security Test',
        scriptCode: `
          function handleRequest(context) {
            try {
              const fs = require('fs');
              return { hasFs: true };
            } catch (e) {
              return { secure: true, error: e.message };
            }
          }
        `,
        timeoutSeconds: 10,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://localhost:3000/api/security',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(true);
      expect(result.data.secure).toBe(true);
      expect(result.data.hasFs).toBeUndefined();
    });

    it('should prevent access to process object', async () => {
      const endpoint = {
        id: testEndpointId,
        path: '/api/process',
        method: 'GET' as const,
        name: 'Process Test',
        scriptCode: `
          function handleRequest(context) {
            try {
              const env = process.env;
              return { hasEnv: true };
            } catch (e) {
              return { secure: true, error: e.message };
            }
          }
        `,
        timeoutSeconds: 10,
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const request = {
        method: 'GET',
        url: 'http://localhost:3000/api/process',
        params: {},
        headers: {},
        body: null,
        ip: '127.0.0.1'
      };

      const result = await executor.execute(endpoint, request);

      expect(result.success).toBe(true);
      expect(result.data.secure).toBe(true);
      expect(result.data.hasEnv).toBeUndefined();
    });
  });
});