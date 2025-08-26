import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/app/api/_lib/middleware';
import { ApiError } from '@/app/api/_lib/errors';
import { EndpointRepository } from '@/lib/repositories/endpoint.repository';
import { PlaywrightExecutor } from '@/lib/playwright-executor';
import { createClient } from '@/lib/supabase/client';
import { RateLimiter } from '@/lib/rate-limiter';

const playwrightExecutor = new PlaywrightExecutor();
const rateLimiter = new RateLimiter(50, 60000); // 50 requests per minute per IP

// Initialize executor on server startup
if (typeof window === 'undefined') {
  playwrightExecutor.initialize().catch(console.error);
}

async function handleExecute(
  req: NextRequest,
  { params }: { params: { path: string[] } }
): Promise<NextResponse> {
  // Extract the full path from dynamic segments
  const fullPath = `/api/${params.path.join('/')}`;
  const method = req.method as 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

  // Create Supabase client
  const supabase = createClient();
  const endpointRepository = new EndpointRepository(supabase);

  // Look up endpoint by path and method
  const endpoint = await endpointRepository.findByPathAndMethod(fullPath, method);

  if (!endpoint || !endpoint.isActive) {
    throw new ApiError(
      'NOT_FOUND',
      404,
      `Endpoint ${method} ${fullPath} not found or inactive`
    );
  }

  // Extract request parameters with validation
  const url = new URL(req.url);
  const queryParams = Object.fromEntries(url.searchParams);
  
  let bodyParams = {};
  if (method !== 'GET' && method !== 'DELETE') {
    try {
      const contentType = req.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const body = await req.json();
        // Limit body size to prevent DoS
        const bodyString = JSON.stringify(body);
        if (bodyString.length > 1024 * 1024) { // 1MB limit
          throw new ApiError(
            'PAYLOAD_TOO_LARGE',
            413,
            'Request body too large (max 1MB)'
          );
        }
        bodyParams = body;
      }
    } catch (e) {
      if (e instanceof ApiError) throw e;
      // Body might not be JSON, that's okay
    }
  }

  // Get client IP
  const ip = req.headers.get('x-forwarded-for') || 
             req.headers.get('x-real-ip') || 
             'unknown';

  // Apply rate limiting
  rateLimiter.check(ip);

  // Prepare execution request
  const executionRequest = {
    method,
    url: req.url,
    params: { ...queryParams, ...bodyParams },
    headers: Object.fromEntries(req.headers.entries()),
    body: bodyParams,
    ip
  };

  // Execute the script
  const result = await playwrightExecutor.execute(endpoint, executionRequest);

  // Handle file downloads
  if (result.file) {
    return new NextResponse(result.file.buffer, {
      headers: {
        'Content-Type': result.file.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${result.file.filename}"`,
        'Content-Length': result.file.buffer.length.toString()
      }
    });
  }

  // Return JSON response
  if (result.success) {
    return NextResponse.json({
      success: true,
      data: result.data,
      executionTime: result.executionTime
    });
  } else {
    return NextResponse.json({
      success: false,
      error: {
        code: result.error?.code || 'EXECUTION_ERROR',
        message: result.error?.message || 'Script execution failed',
        details: result.error?.details
      }
    }, { status: result.error?.statusCode || 500 });
  }
}

export const GET = withErrorHandler(handleExecute);
export const POST = withErrorHandler(handleExecute);
export const PUT = withErrorHandler(handleExecute);
export const DELETE = withErrorHandler(handleExecute);
export const PATCH = withErrorHandler(handleExecute);