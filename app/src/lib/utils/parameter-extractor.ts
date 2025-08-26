import { NextRequest } from 'next/server';

/**
 * Extracts query parameters from a URL
 */
export function extractQueryParams(url: URL): Record<string, unknown> {
  const params: Record<string, unknown> = {};
  
  url.searchParams.forEach((value, key) => {
    // Handle array parameters (e.g., ids[]=1&ids[]=2)
    if (key.endsWith('[]')) {
      const arrayKey = key.slice(0, -2);
      if (!params[arrayKey]) {
        params[arrayKey] = [];
      }
      (params[arrayKey] as string[]).push(value);
    } else if (params[key]) {
      // Convert to array if multiple values for same key
      if (!Array.isArray(params[key])) {
        params[key] = [params[key]];
      }
      (params[key] as string[]).push(value);
    } else {
      params[key] = value;
    }
  });
  
  return params;
}

/**
 * Extracts body parameters from a request
 */
export async function extractBodyParams(request: NextRequest): Promise<Record<string, unknown>> {
  const method = request.method.toUpperCase();
  
  // Only extract body for methods that typically have one
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    return {};
  }
  
  const contentType = request.headers.get('content-type') || '';
  
  try {
    if (contentType.includes('application/json')) {
      const body = await request.json();
      return body || {};
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const text = await request.text();
      const params = new URLSearchParams(text);
      const result: Record<string, unknown> = {};
      
      params.forEach((value, key) => {
        // Handle array parameters
        if (key.endsWith('[]')) {
          const arrayKey = key.slice(0, -2);
          if (!result[arrayKey]) {
            result[arrayKey] = [];
          }
          (result[arrayKey] as string[]).push(value);
        } else if (result[key]) {
          if (!Array.isArray(result[key])) {
            result[key] = [result[key]];
          }
          (result[key] as string[]).push(value);
        } else {
          result[key] = value;
        }
      });
      
      return result;
    }
  } catch (error) {
    console.error('Failed to parse body:', error);
  }
  
  return {};
}

/**
 * Extracts path parameters from dynamic route segments
 */
export function extractPathParams(
  pathname: string,
  routePattern: string
): Record<string, string | string[]> {
  const params: Record<string, string | string[]> = {};
  
  // Remove /api/execute prefix if present
  const cleanPath = pathname.replace(/^\/api\/execute\//, '').replace(/\/$/, '');
  
  // For catch-all routes [...path], return the segments as an array
  if (routePattern.includes('[...')) {
    const segments = cleanPath ? cleanPath.split('/').filter(Boolean) : [];
    params.path = segments;
  }
  
  return params;
}

/**
 * Extracts headers from a request
 */
export function extractHeaders(request: NextRequest): Record<string, string> {
  const headers: Record<string, string> = {};
  
  // Convert Headers object to plain object
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });
  
  return headers;
}

/**
 * Type coercion for parameter values
 */
export function coerceParameterTypes(params: Record<string, unknown>): Record<string, unknown> {
  const coerced: Record<string, unknown> = {};
  
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      // Recursively coerce array elements
      coerced[key] = value.map(v => coerceSingleValue(v));
    } else if (value !== null && typeof value === 'object') {
      // Recursively coerce nested objects
      coerced[key] = coerceParameterTypes(value as Record<string, unknown>);
    } else {
      coerced[key] = coerceSingleValue(value);
    }
  }
  
  return coerced;
}

/**
 * Coerce a single value to appropriate type
 */
function coerceSingleValue(value: unknown): unknown {
  // Already not a string, return as-is
  if (typeof value !== 'string') {
    return value;
  }
  
  // Empty string remains empty string
  if (value === '') {
    return value;
  }
  
  // Boolean strings
  if (value === 'true') return true;
  if (value === 'false') return false;
  
  // Numeric strings (including decimals)
  if (/^-?\d+(\.\d+)?$/.test(value)) {
    const num = Number(value);
    if (!isNaN(num)) {
      return num;
    }
  }
  
  // JSON strings
  if ((value.startsWith('{') && value.endsWith('}')) || 
      (value.startsWith('[') && value.endsWith(']'))) {
    try {
      return JSON.parse(value);
    } catch {
      // Not valid JSON, return as string
    }
  }
  
  // Default: return original string
  return value;
}

/**
 * Main function to extract all parameters from a request
 */
export async function extractParams(
  request: NextRequest,
  pathSegments?: string[]
): Promise<{
  query: Record<string, unknown>;
  body: Record<string, unknown>;
  path: Record<string, string | string[]>;
  headers: Record<string, string>;
  combined: Record<string, unknown>;
}> {
  const url = new URL(request.url);
  
  // Extract parameters from different sources
  const queryParams = extractQueryParams(url);
  const bodyParams = await extractBodyParams(request);
  const pathParams = pathSegments ? { path: pathSegments } : {};
  const headers = extractHeaders(request);
  
  // Combine all parameters (body takes precedence over query)
  // Path params are not coerced
  const combinedParams = {
    ...coerceParameterTypes(queryParams),
    ...pathParams,  // Don't coerce path segments
    ...coerceParameterTypes(bodyParams)
  };
  
  return {
    query: coerceParameterTypes(queryParams),
    body: coerceParameterTypes(bodyParams),
    path: pathParams,
    headers,
    combined: combinedParams
  };
}