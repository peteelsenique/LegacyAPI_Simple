import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/app/api/_lib/middleware';
import { ApiError, ErrorCodes } from '@/app/api/_lib/errors';
import { EndpointRepository } from '@/lib/repositories/endpoint.repository';
import { PlaywrightExecutor } from '@/lib/playwright-executor';
import { createClient } from '@/lib/supabase/client';
import { RateLimiter } from '@/lib/rate-limiter';
import { extractParams } from '@/lib/utils/parameter-extractor';
import { validateParameterSize } from '@/app/api/_lib/validation/parameter-schemas';

const playwrightExecutor = new PlaywrightExecutor();
const rateLimiter = new RateLimiter(50, 60000); // 50 requests per minute per IP

// Initialize executor on server startup
if (typeof window === 'undefined') {
  playwrightExecutor.initialize().catch(console.error);
}

async function handleExecute(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  // Await params as required in Next.js 15
  const { path } = await params;
  
  // Extract the full path from dynamic segments
  const fullPath = `/api/${path.join('/')}`;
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

  // Extract all parameters using the new utility
  const extractedParams = await extractParams(req, path);
  
  // Validate parameter sizes to prevent DoS
  try {
    validateParameterSize(extractedParams.combined);
  } catch (error) {
    throw new ApiError(
      'PAYLOAD_TOO_LARGE',
      413,
      error instanceof Error ? error.message : 'Request parameters too large'
    );
  }

  // Get client IP
  const ip = req.headers.get('x-forwarded-for') || 
             req.headers.get('x-real-ip') || 
             'unknown';

  // Apply rate limiting
  rateLimiter.check(ip);

  // Prepare execution request with extracted parameters
  const executionRequest = {
    method,
    url: req.url,
    params: extractedParams.combined,
    headers: extractedParams.headers,
    body: extractedParams.body,
    query: extractedParams.query,
    path: extractedParams.path,
    ip
  };

  // Execute the script
  const result = await playwrightExecutor.execute(endpoint, executionRequest);

  // Handle file downloads
  // Check if the client requested JSON format (for testing purposes)
  const url = new URL(req.url);
  const formatParam = url.searchParams.get('format');
  
  if (result.file && formatParam !== 'json') {
    const fileSize = result.file.buffer.length;
    
    // Stream large files (over 10MB)
    if (fileSize > 10 * 1024 * 1024) {
      const stream = new ReadableStream({
        start(controller) {
          const chunkSize = 1024 * 1024; // 1MB chunks
          let offset = 0;
          
          function pushChunk() {
            if (offset >= fileSize) {
              controller.close();
              return;
            }
            
            const chunk = result.file!.buffer.subarray(offset, offset + chunkSize);
            controller.enqueue(chunk);
            offset += chunkSize;
            
            // Use setTimeout to avoid blocking
            setTimeout(pushChunk, 0);
          }
          
          pushChunk();
        },
        cancel() {
          // Cleanup if stream is cancelled
          console.log('Stream cancelled');
        }
      });
      
      return new NextResponse(stream, {
        headers: {
          'Content-Type': result.file.mimeType || 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${result.file.filename}"`,
          'Content-Length': fileSize.toString(),
          'Cache-Control': 'private, no-cache, no-store, must-revalidate',
          'Transfer-Encoding': 'chunked'
        }
      });
    }
    
    // For smaller files, send directly
    return new NextResponse(result.file.buffer, {
      headers: {
        'Content-Type': result.file.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${result.file.filename}"`,
        'Content-Length': fileSize.toString(),
        'Cache-Control': 'private, no-cache, no-store, must-revalidate'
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