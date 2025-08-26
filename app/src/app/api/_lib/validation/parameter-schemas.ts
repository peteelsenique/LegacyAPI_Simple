import { z } from 'zod';

// Maximum size for any single parameter value (prevent DoS)
const MAX_PARAM_SIZE = 10000; // 10KB per parameter
const MAX_TOTAL_PARAMS_SIZE = 100000; // 100KB total

/**
 * Common parameter patterns
 */
export const commonParameterSchemas = {
  // Pagination parameters
  pagination: z.object({
    page: z.coerce.number().int().min(1).default(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).default(20).optional(),
  }),
  
  // Search/filter parameters
  search: z.object({
    search: z.string().max(255).optional(),
    filter: z.string().max(1000).optional(),
  }),
  
  // ID parameter (UUID format)
  uuid: z.string().uuid(),
  
  // Array of IDs
  ids: z.array(z.string().uuid()).max(100),
  
  // Boolean parameter
  boolean: z.enum(['true', 'false', '1', '0']).transform(val => 
    val === 'true' || val === '1'
  ),
  
  // Date range parameters
  dateRange: z.object({
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }),
  
  // Sort parameters
  sort: z.object({
    sortBy: z.string().max(50).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  })
};

/**
 * Parameter size validation
 */
export function validateParameterSize(params: Record<string, unknown>): void {
  let totalSize = 0;
  
  for (const [key, value] of Object.entries(params)) {
    const size = JSON.stringify(value).length;
    
    if (size > MAX_PARAM_SIZE) {
      throw new Error(`Parameter '${key}' exceeds maximum size limit of ${MAX_PARAM_SIZE} bytes`);
    }
    
    totalSize += size;
  }
  
  if (totalSize > MAX_TOTAL_PARAMS_SIZE) {
    throw new Error(`Total parameters size exceeds maximum limit of ${MAX_TOTAL_PARAMS_SIZE} bytes`);
  }
}

/**
 * Validate parameters against a schema with size limits
 */
export function validateParameters<T>(
  params: unknown,
  schema: z.ZodSchema<T>
): T {
  // First check size limits
  if (typeof params === 'object' && params !== null) {
    validateParameterSize(params as Record<string, unknown>);
  }
  
  // Then validate against schema
  const result = schema.safeParse(params);
  
  if (!result.success) {
    const errors = result.error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message,
      code: err.code
    }));
    
    throw new ValidationError('Parameter validation failed', errors);
  }
  
  return result.data;
}

/**
 * Custom validation error class
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public errors: Array<{
      field: string;
      message: string;
      code: string;
    }>
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Middleware function to validate request parameters
 */
export async function validateRequestParameters<T>(
  params: unknown,
  schema: z.ZodSchema<T>
): Promise<{ 
  valid: true; 
  data: T;
} | { 
  valid: false; 
  errors: Array<{
    field: string;
    message: string;
    code: string;
  }>;
}> {
  try {
    const data = validateParameters(params, schema);
    return { valid: true, data };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { valid: false, errors: error.errors };
    }
    
    // Size limit or other errors
    return {
      valid: false,
      errors: [{
        field: 'general',
        message: error instanceof Error ? error.message : 'Validation failed',
        code: 'VALIDATION_ERROR'
      }]
    };
  }
}

/**
 * Helper to create parameter schema for specific endpoint
 */
export function createEndpointParameterSchema(config: {
  query?: z.ZodSchema;
  body?: z.ZodSchema;
  path?: z.ZodSchema;
}) {
  return z.object({
    query: config.query || z.object({}).optional(),
    body: config.body || z.object({}).optional(),
    path: config.path || z.object({}).optional(),
  });
}

const parameterSchemas = {
  commonParameterSchemas,
  validateParameters,
  validateParameterSize,
  validateRequestParameters,
  createEndpointParameterSchema,
  ValidationError
};

export default parameterSchemas;