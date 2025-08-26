import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/endpoints/test/route';
import { PlaywrightExecutor } from '@/lib/playwright-executor';
import type { TestEndpointRequest } from '@legacyapi/shared';

// Mock PlaywrightExecutor
vi.mock('@/lib/playwright-executor', () => ({
  PlaywrightExecutor: vi.fn().mockImplementation(() => ({
    initialize: vi.fn(),
    execute: vi.fn(),
  })),
}));

interface MockExecutor {
  initialize: ReturnType<typeof vi.fn>;
  execute: ReturnType<typeof vi.fn>;
}

describe('POST /api/endpoints/test', () => {
  let mockExecutor: MockExecutor;

  beforeEach(() => {
    vi.clearAllMocks();
    mockExecutor = new PlaywrightExecutor();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should execute test successfully with valid request', async () => {
    const testRequest: TestEndpointRequest = {
      scriptCode: 'return { success: true, data: "Test data" };',
      timeoutSeconds: 30,
      testData: {
        params: { id: '123' },
        body: { name: 'Test' },
        headers: { 'X-Test': 'value' },
      },
    };

    mockExecutor.execute.mockResolvedValueOnce({
      success: true,
      data: 'Test data',
      executionTime: 100,
    });

    const request = new NextRequest('http://localhost:3000/api/endpoints/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest),
    });

    const response = await POST(request);
    const responseData = await response.json();

    expect(response.status).toBe(200);
    expect(responseData.success).toBe(true);
    expect(responseData.data).toMatchObject({
      status: 'success',
      responseData: 'Test data',
      durationMs: expect.any(Number),
      consoleLogs: expect.any(Array),
      httpStatus: 200,
    });
    expect(mockExecutor.initialize).toHaveBeenCalled();
    expect(mockExecutor.execute).toHaveBeenCalled();
  });

  it('should return validation error for invalid request', async () => {
    const invalidRequest = {
      // Missing scriptCode
      timeoutSeconds: 30,
      testData: {},
    };

    const request = new NextRequest('http://localhost:3000/api/endpoints/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(invalidRequest),
    });

    const response = await POST(request);
    const responseData = await response.json();

    expect(response.status).toBe(400);
    expect(responseData.success).toBe(false);
    expect(responseData.error.code).toBe('VALIDATION_ERROR');
    expect(mockExecutor.execute).not.toHaveBeenCalled();
  });

  it('should return syntax error for invalid JavaScript', async () => {
    const testRequest: TestEndpointRequest = {
      scriptCode: 'this is not valid javascript {{{',
      timeoutSeconds: 30,
      testData: {
        params: {},
        body: {},
        headers: {},
      },
    };

    const request = new NextRequest('http://localhost:3000/api/endpoints/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest),
    });

    const response = await POST(request);
    const responseData = await response.json();

    expect(response.status).toBe(200);
    expect(responseData.success).toBe(false);
    expect(responseData.data.status).toBe('failed');
    expect(responseData.data.errorCode).toBe('SYNTAX_ERROR');
    expect(mockExecutor.execute).not.toHaveBeenCalled();
  });

  it('should handle execution timeout', async () => {
    const testRequest: TestEndpointRequest = {
      scriptCode: 'await new Promise(r => setTimeout(r, 10000));',
      timeoutSeconds: 1, // 1 second timeout
      testData: {
        params: {},
        body: {},
        headers: {},
      },
    };

    // Simulate timeout by rejecting after delay
    mockExecutor.execute.mockImplementation(() => 
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Execution timeout')), 1100)
      )
    );

    const request = new NextRequest('http://localhost:3000/api/endpoints/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest),
    });

    const response = await POST(request);
    const responseData = await response.json();

    expect(response.status).toBe(200);
    expect(responseData.data.status).toBe('timeout');
    expect(responseData.data.errorCode).toBe('TIMEOUT');
    expect(responseData.data.errorMessage).toContain('timed out');
  });

  it('should handle execution failure', async () => {
    const testRequest: TestEndpointRequest = {
      scriptCode: 'throw new Error("Script error");',
      timeoutSeconds: 30,
      testData: {
        params: {},
        body: {},
        headers: {},
      },
    };

    mockExecutor.execute.mockResolvedValueOnce({
      success: false,
      error: {
        code: 'SCRIPT_ERROR',
        message: 'Script error',
        details: 'Error: Script error\n    at line 1',
      },
      executionTime: 50,
    });

    const request = new NextRequest('http://localhost:3000/api/endpoints/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest),
    });

    const response = await POST(request);
    const responseData = await response.json();

    expect(response.status).toBe(200);
    expect(responseData.success).toBe(false);
    expect(responseData.data.status).toBe('failed');
    expect(responseData.data.errorMessage).toContain('Script error');
    expect(responseData.data.errorCode).toBe('SCRIPT_ERROR');
  });

  it('should capture console logs during execution', async () => {
    const testRequest: TestEndpointRequest = {
      scriptCode: `
        console.log('Test log');
        console.warn('Warning message');
        console.error('Error message');
        return { success: true };
      `,
      timeoutSeconds: 30,
      testData: {
        params: {},
        body: {},
        headers: {},
      },
    };

    mockExecutor.execute.mockImplementation(async () => {
      // Simulate console logs during execution
      console.log('Test log');
      console.warn('Warning message');
      console.error('Error message');
      
      return {
        success: true,
        data: { success: true },
        executionTime: 100,
      };
    });

    const request = new NextRequest('http://localhost:3000/api/endpoints/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest),
    });

    const response = await POST(request);
    const responseData = await response.json();

    expect(response.status).toBe(200);
    expect(responseData.success).toBe(true);
    expect(responseData.data.consoleLogs).toEqual(expect.arrayContaining([
      'Test log',
      '[WARN] Warning message',
      '[ERROR] Error message',
    ]));
  });

  it('should validate timeout range', async () => {
    const testRequest: TestEndpointRequest = {
      scriptCode: 'return { success: true };',
      timeoutSeconds: 400, // Exceeds max of 300
      testData: {
        params: {},
        body: {},
        headers: {},
      },
    };

    const request = new NextRequest('http://localhost:3000/api/endpoints/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest),
    });

    const response = await POST(request);
    const responseData = await response.json();

    expect(response.status).toBe(400);
    expect(responseData.success).toBe(false);
    expect(responseData.error.code).toBe('VALIDATION_ERROR');
    expect(responseData.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: ['timeoutSeconds'],
          message: expect.stringContaining('300'),
        }),
      ])
    );
  });

  it('should include stack trace in dev mode', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    const testRequest: TestEndpointRequest = {
      scriptCode: 'throw new Error("Dev error");',
      timeoutSeconds: 30,
      testData: {
        params: {},
        body: {},
        headers: {},
      },
    };

    mockExecutor.execute.mockResolvedValueOnce({
      success: false,
      error: {
        code: 'SCRIPT_ERROR',
        message: 'Dev error',
        details: 'Error: Dev error\n    at script.js:1:7',
      },
      executionTime: 50,
    });

    const request = new NextRequest('http://localhost:3000/api/endpoints/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest),
    });

    const response = await POST(request);
    const responseData = await response.json();

    expect(response.status).toBe(200);
    expect(responseData.data.errorMessage).toContain('Stack trace:');
    expect(responseData.data.errorMessage).toContain('at script.js:1:7');

    process.env.NODE_ENV = originalEnv;
  });

  it('should check for async/await issues', async () => {
    const testRequest: TestEndpointRequest = {
      scriptCode: 'const result = await fetch("https://api.example.com");', // await without async
      timeoutSeconds: 30,
      testData: {
        params: {},
        body: {},
        headers: {},
      },
    };

    const request = new NextRequest('http://localhost:3000/api/endpoints/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest),
    });

    const response = await POST(request);
    const responseData = await response.json();

    expect(response.status).toBe(200);
    expect(responseData.success).toBe(false);
    expect(responseData.data.status).toBe('failed');
    expect(responseData.data.errorMessage).toContain('await but is not in an async function');
  });
});