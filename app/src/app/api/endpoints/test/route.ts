import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandler, BadRequestError, InternalError } from '@/app/api/_lib/errors';
import { PlaywrightExecutor } from '@/lib/playwright-executor';
import type { TestEndpointRequest, TestResult } from '@legacyapi/shared';

// Validate request schema - support both old and new formats
const testEndpointSchema = z.union([
  // New format from TestPanel component
  z.object({
    scriptCode: z.string().min(1, 'Script code is required'),
    timeoutSeconds: z
      .number()
      .min(5, 'Timeout must be at least 5 seconds')
      .max(300, 'Timeout cannot exceed 300 seconds'),
    testData: z.object({
      params: z.record(z.any()).optional(),
      body: z.any().optional(),
      headers: z.record(z.string()).optional(),
    }),
  }),
  // Old format from TestExecutionPanel component
  z.object({
    script: z.string().min(1, 'Script code is required'),
    testData: z.any(),
  }),
]);

// Initialize executor
const executor = new PlaywrightExecutor();
let executorInitialized = false;

// Helper to ensure executor is initialized
async function ensureExecutor() {
  if (!executorInitialized) {
    await executor.initialize();
    executorInitialized = true;
  }
}

// Helper to validate JavaScript syntax
function validateJavaScriptSyntax(code: string): { valid: boolean; error?: string } {
  try {
    // Basic syntax check using Function constructor
    new Function(code);
    
    // Check for common async/await issues
    if (code.includes('await') && !code.includes('async')) {
      return { 
        valid: false, 
        error: 'Code contains await but is not in an async function' 
      };
    }
    
    return { valid: true };
  } catch (error) {
    return { 
      valid: false, 
      error: error instanceof Error ? error.message : 'Invalid JavaScript syntax' 
    };
  }
}

// Helper to capture console logs
function createConsoleCapture() {
  const logs: string[] = [];
  const originalConsole = {
    log: console.log,
    error: console.error,
    warn: console.warn,
    info: console.info,
  };

  const capture = {
    start: () => {
      console.log = (...args: any[]) => {
        logs.push(args.map(arg => String(arg)).join(' '));
        originalConsole.log(...args);
      };
      console.error = (...args: any[]) => {
        logs.push(`[ERROR] ${args.map(arg => String(arg)).join(' ')}`);
        originalConsole.error(...args);
      };
      console.warn = (...args: any[]) => {
        logs.push(`[WARN] ${args.map(arg => String(arg)).join(' ')}`);
        originalConsole.warn(...args);
      };
      console.info = (...args: any[]) => {
        logs.push(`[INFO] ${args.map(arg => String(arg)).join(' ')}`);
        originalConsole.info(...args);
      };
    },
    stop: () => {
      console.log = originalConsole.log;
      console.error = originalConsole.error;
      console.warn = originalConsole.warn;
      console.info = originalConsole.info;
    },
    getLogs: () => [...logs],
  };

  return capture;
}

export const POST = withErrorHandler(async (req: NextRequest): Promise<NextResponse> => {
  try {
    // Parse and validate request body
    const body = await req.json();
    
    // Log the incoming request for debugging
    console.log('Test endpoint received body:', JSON.stringify(body, null, 2));
    
    const validationResult = testEndpointSchema.safeParse(body);
    
    if (!validationResult.success) {
      console.error('Validation failed:', validationResult.error.issues);
      throw new BadRequestError('Invalid request data', validationResult.error.issues);
    }

    // Normalize the request format
    let testRequest: TestEndpointRequest;
    const validData = validationResult.data;
    
    if ('script' in validData) {
      // Old format from TestExecutionPanel
      testRequest = {
        scriptCode: validData.script,
        timeoutSeconds: 30, // Default timeout for old format
        testData: validData.testData || { params: {}, body: {}, headers: {} },
      };
    } else {
      // New format from TestPanel
      testRequest = validData as TestEndpointRequest;
    }

    // Validate JavaScript syntax before execution
    const syntaxCheck = validateJavaScriptSyntax(testRequest.scriptCode);
    if (!syntaxCheck.valid) {
      return NextResponse.json({
        success: false,
        data: {
          status: 'failed',
          errorMessage: syntaxCheck.error,
          errorCode: 'SYNTAX_ERROR',
          durationMs: 0,
          consoleLogs: [],
        } as TestResult,
      });
    }

    // Ensure executor is initialized
    await ensureExecutor();

    // Create console capture
    const consoleCapture = createConsoleCapture();
    
    // Create a temporary endpoint object for execution
    const tempEndpoint = {
      id: 'test-' + Date.now(),
      path: '/api/test',
      method: 'POST' as const,
      name: 'Test Execution',
      description: 'Temporary endpoint for testing',
      scriptCode: testRequest.scriptCode,
      timeoutSeconds: testRequest.timeoutSeconds,
      isActive: true,
      executionCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Create execution request
    const executionRequest = {
      method: 'POST',
      url: req.url,
      params: testRequest.testData.params || {},
      body: testRequest.testData.body,
      headers: {
        ...testRequest.testData.headers,
        'Content-Type': 'application/json',
      },
      ip: req.headers.get('x-forwarded-for') || 'test-client',
      query: testRequest.testData.params,
    };

    const startTime = Date.now();
    let result: TestResult;
    
    try {
      // Start console capture
      consoleCapture.start();
      
      // Execute the script with timeout
      const executionPromise = executor.execute(tempEndpoint, executionRequest);
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Execution timeout')), testRequest.timeoutSeconds * 1000);
      });

      const executionResult = await Promise.race([executionPromise, timeoutPromise])
        .catch((error) => {
          if (error.message === 'Execution timeout') {
            return {
              success: false,
              error: {
                code: 'TIMEOUT',
                message: `Execution timed out after ${testRequest.timeoutSeconds} seconds`,
              },
              executionTime: testRequest.timeoutSeconds * 1000,
            };
          }
          throw error;
        });

      // Stop console capture
      consoleCapture.stop();
      const consoleLogs = consoleCapture.getLogs();
      
      const durationMs = Date.now() - startTime;

      // Format result based on execution outcome
      if (executionResult.success) {
        result = {
          status: 'success',
          responseData: executionResult.data,
          durationMs,
          consoleLogs,
          httpStatus: 200,
          headers: {
            'Content-Type': 'application/json',
            'X-Execution-Time': `${durationMs}ms`,
          },
        };
      } else if (executionResult.error?.code === 'TIMEOUT') {
        result = {
          status: 'timeout',
          errorMessage: executionResult.error.message,
          errorCode: 'TIMEOUT',
          durationMs,
          consoleLogs,
        };
      } else {
        result = {
          status: 'failed',
          errorMessage: executionResult.error?.message || 'Execution failed',
          errorCode: executionResult.error?.code || 'EXECUTION_ERROR',
          durationMs,
          consoleLogs,
        };

        // In dev mode, include stack trace
        if (process.env.NODE_ENV === 'development' && executionResult.error?.details) {
          result.errorMessage += `\n\nStack trace:\n${executionResult.error.details}`;
        }
      }
    } catch (error) {
      // Stop console capture in case of error
      consoleCapture.stop();
      const consoleLogs = consoleCapture.getLogs();
      const durationMs = Date.now() - startTime;

      result = {
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Unknown error occurred',
        errorCode: 'EXECUTION_ERROR',
        durationMs,
        consoleLogs,
      };

      // In dev mode, include stack trace
      if (process.env.NODE_ENV === 'development' && error instanceof Error && error.stack) {
        result.errorMessage += `\n\nStack trace:\n${error.stack}`;
      }
    }

    return NextResponse.json({
      success: result.status === 'success',
      data: result,
    });
    
  } catch (error) {
    console.error('Test endpoint error:', error);
    
    if (error instanceof BadRequestError) {
      throw error;
    }
    
    throw new InternalError(
      error instanceof Error ? error.message : 'Failed to execute test'
    );
  }
});