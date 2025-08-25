import { NextRequest } from 'next/server';
import { withErrorHandler } from '@/app/api/_lib/middleware';
import { successResponse } from '@/app/api/_lib/responses';
import { 
  NotFoundError,
  BadRequestError,
  InternalError
} from '@/app/api/_lib/errors';
import { EndpointRepository, ExecutionLogRepository } from '@/lib/repositories';
import { getSupabaseServer } from '@/lib/supabase';
import { ExecutionRequest, ExecutionResult } from '@/types/api';

interface RouteParams {
  params: Promise<{ path: string[] }>;
}

// Dynamic route handler for executing endpoints
async function handleExecution(
  req: NextRequest, 
  context: RouteParams
): Promise<any> {
  const { path: pathSegments } = await context.params;
  const method = req.method;
  
  // Reconstruct the API path
  const apiPath = `/api/${pathSegments.join('/')}`;
  
  // Initialize repositories
  const supabase = getSupabaseServer();
  const endpointRepository = new EndpointRepository(supabase);
  const logRepository = new ExecutionLogRepository(supabase);
  
  // Find the endpoint
  const endpoint = await endpointRepository.findByPath(apiPath, method);
  
  if (!endpoint) {
    throw NotFoundError(`Endpoint ${method} ${apiPath}`);
  }
  
  if (!endpoint.isActive) {
    throw BadRequestError('Endpoint is not active');
  }
  
  // Prepare execution request
  const executionRequest: ExecutionRequest = {
    params: Object.fromEntries(req.nextUrl.searchParams),
    headers: Object.fromEntries(req.headers.entries())
  };
  
  // Get body if present
  if (method !== 'GET' && method !== 'HEAD') {
    try {
      executionRequest.body = await req.json();
    } catch {
      // Body might not be JSON or might be empty
      executionRequest.body = null;
    }
  }
  
  // Start execution timer
  const startTime = Date.now();
  let executionResult: ExecutionResult;
  
  try {
    // TODO: In a future story, this will execute the script through the sandbox
    // For now, we'll return a mock response
    executionResult = {
      success: true,
      data: {
        message: 'Script execution not yet implemented',
        endpoint: {
          id: endpoint.id,
          path: endpoint.path,
          method: endpoint.method,
          name: endpoint.name
        },
        request: executionRequest
      },
      consoleLogs: ['Mock execution completed'],
      durationMs: Date.now() - startTime
    };
  } catch (error) {
    executionResult = {
      success: false,
      error: {
        message: error instanceof Error ? error.message : 'Script execution failed',
        code: 'EXECUTION_ERROR'
      },
      consoleLogs: [],
      durationMs: Date.now() - startTime
    };
  }
  
  // Log the execution
  try {
    await logRepository.create({
      endpointId: endpoint.id,
      endpointPath: endpoint.path,
      method: endpoint.method,
      status: executionResult.success ? 'success' : 'failed',
      requestData: executionRequest,
      responseData: executionResult.data,
      errorMessage: executionResult.error?.message,
      errorCode: executionResult.error?.code,
      durationMs: executionResult.durationMs,
      consoleLogs: executionResult.consoleLogs
    });
    
    // Update execution stats
    await endpointRepository.updateExecutionStats(endpoint.id);
  } catch (logError) {
    // Log error but don't fail the request
    console.error('Failed to log execution:', logError);
  }
  
  // Return the result
  if (executionResult.success) {
    return successResponse(executionResult.data);
  } else {
    throw InternalError(executionResult.error?.message || 'Script execution failed');
  }
}

// Export handlers for all HTTP methods
export const GET = withErrorHandler((req: NextRequest, context: RouteParams) => 
  handleExecution(req, context)
);

export const POST = withErrorHandler((req: NextRequest, context: RouteParams) => 
  handleExecution(req, context)
);

export const PUT = withErrorHandler((req: NextRequest, context: RouteParams) => 
  handleExecution(req, context)
);

export const DELETE = withErrorHandler((req: NextRequest, context: RouteParams) => 
  handleExecution(req, context)
);

export const PATCH = withErrorHandler((req: NextRequest, context: RouteParams) => 
  handleExecution(req, context)
);