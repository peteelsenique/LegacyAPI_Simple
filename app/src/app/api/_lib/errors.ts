import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// Error codes
export const ErrorCodes = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  BAD_REQUEST: 'BAD_REQUEST',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  CONFLICT: 'CONFLICT',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE'
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

// ApiError class
export class ApiError extends Error {
  constructor(
    public code: ErrorCode,
    public statusCode: number,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Common error factory functions
export const ValidationError = (message: string, details?: any) =>
  new ApiError(ErrorCodes.VALIDATION_ERROR, 400, message, details);

export const NotFoundError = (resource: string) =>
  new ApiError(ErrorCodes.NOT_FOUND, 404, `${resource} not found`);

export const UnauthorizedError = (message = 'Unauthorized') =>
  new ApiError(ErrorCodes.UNAUTHORIZED, 401, message);

export const ForbiddenError = (message = 'Forbidden') =>
  new ApiError(ErrorCodes.FORBIDDEN, 403, message);

export const BadRequestError = (message: string, details?: any) =>
  new ApiError(ErrorCodes.BAD_REQUEST, 400, message, details);

export const InternalError = (message = 'An unexpected error occurred') =>
  new ApiError(ErrorCodes.INTERNAL_ERROR, 500, message);

export const DatabaseError = (message: string, details?: any) =>
  new ApiError(ErrorCodes.DATABASE_ERROR, 500, message, details);

export const ConflictError = (message: string, details?: any) =>
  new ApiError(ErrorCodes.CONFLICT, 409, message, details);

// Request ID generation
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// Error logging
export function logError(error: unknown, requestId: string, req?: NextRequest): void {
  const timestamp = new Date().toISOString();
  const method = req?.method || 'UNKNOWN';
  const url = req?.url || 'UNKNOWN';

  console.error(JSON.stringify({
    timestamp,
    requestId,
    method,
    url,
    error: error instanceof Error ? {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...(error instanceof ApiError && {
        code: error.code,
        statusCode: error.statusCode,
        details: error.details
      })
    } : error
  }, null, 2));
}

// Error handler middleware
export function withErrorHandler(
  handler: (req: NextRequest, context?: any) => Promise<NextResponse>
) {
  return async (req: NextRequest, context?: any): Promise<NextResponse> => {
    const requestId = generateRequestId();
    
    try {
      // Add request ID to response headers
      const response = await handler(req, context);
      response.headers.set('X-Request-Id', requestId);
      return response;
    } catch (error) {
      // Log the error
      logError(error, requestId, req);

      // Handle ApiError
      if (error instanceof ApiError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: error.code,
              message: error.message,
              details: error.details,
              timestamp: new Date().toISOString(),
              requestId,
            },
          },
          { 
            status: error.statusCode,
            headers: {
              'X-Request-Id': requestId
            }
          }
        );
      }

      // Handle Zod validation errors
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: ErrorCodes.VALIDATION_ERROR,
              message: 'Invalid request data',
              details: error.issues,
              timestamp: new Date().toISOString(),
              requestId,
            },
          },
          { 
            status: 400,
            headers: {
              'X-Request-Id': requestId
            }
          }
        );
      }

      // Handle generic errors
      // Note: In production, consider using a config object instead of process.env
      const isDevelopment = process.env.NODE_ENV === 'development';
      return NextResponse.json(
        {
          success: false,
          error: {
            code: ErrorCodes.INTERNAL_ERROR,
            message: isDevelopment && error instanceof Error 
              ? error.message 
              : 'An unexpected error occurred',
            timestamp: new Date().toISOString(),
            requestId,
            ...(isDevelopment && error instanceof Error && {
              stack: error.stack
            })
          },
        },
        { 
          status: 500,
          headers: {
            'X-Request-Id': requestId
          }
        }
      );
    }
  };
}