import { NextResponse } from 'next/server';

// Response type definitions
export interface SuccessResponse<T = any> {
  success: true;
  data: T;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    requestId: string;
  };
}

export interface PaginatedResponse<T = any> {
  success: true;
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalPages: number;
    totalItems: number;
  };
}

// Success response function
export function successResponse<T>(
  data: T,
  status: number = 200,
  headers?: HeadersInit
): NextResponse<SuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data
    },
    { status, headers }
  );
}

// Paginated response function
export function paginatedResponse<T>(
  data: T[],
  page: number,
  pageSize: number,
  totalItems: number,
  status: number = 200,
  headers?: HeadersInit
): NextResponse<PaginatedResponse<T>> {
  const totalPages = Math.ceil(totalItems / pageSize);
  
  return NextResponse.json(
    {
      success: true,
      data,
      pagination: {
        page,
        pageSize,
        totalPages,
        totalItems
      }
    },
    { status, headers }
  );
}

// Response type guards
export function isSuccessResponse(response: any): response is SuccessResponse {
  return response && response.success === true && 'data' in response;
}

export function isErrorResponse(response: any): response is ErrorResponse {
  return response && response.success === false && 'error' in response;
}

export function isPaginatedResponse(response: any): response is PaginatedResponse {
  return response && 
    response.success === true && 
    'data' in response && 
    'pagination' in response &&
    Array.isArray(response.data);
}

// Response header helpers
export function getCorsHeaders(origin?: string): HeadersInit {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

export function getCacheHeaders(maxAge: number = 0, sMaxAge: number = 0): HeadersInit {
  if (maxAge === 0 && sMaxAge === 0) {
    return {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    };
  }
  
  const directives = [];
  if (maxAge > 0) directives.push(`max-age=${maxAge}`);
  if (sMaxAge > 0) directives.push(`s-maxage=${sMaxAge}`);
  
  return {
    'Cache-Control': directives.join(', ')
  };
}

export function getContentTypeHeader(type: string = 'application/json'): HeadersInit {
  return {
    'Content-Type': type
  };
}

// Utility function to merge headers
export function mergeHeaders(...headersList: HeadersInit[]): HeadersInit {
  const merged: Record<string, string> = {};
  
  for (const headers of headersList) {
    if (headers instanceof Headers) {
      headers.forEach((value, key) => {
        merged[key] = value;
      });
    } else if (Array.isArray(headers)) {
      headers.forEach(([key, value]) => {
        merged[key] = value;
      });
    } else if (headers) {
      Object.entries(headers).forEach(([key, value]) => {
        merged[key] = String(value);
      });
    }
  }
  
  return merged;
}

// Created response (201)
export function createdResponse<T>(
  data: T,
  headers?: HeadersInit
): NextResponse<SuccessResponse<T>> {
  return successResponse(data, 201, headers);
}

// No content response (204)
export function noContentResponse(headers?: HeadersInit): NextResponse {
  return new NextResponse(null, { status: 204, headers });
}

// Accepted response (202)
export function acceptedResponse<T>(
  data: T,
  headers?: HeadersInit
): NextResponse<SuccessResponse<T>> {
  return successResponse(data, 202, headers);
}