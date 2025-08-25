import { z } from 'zod';

// Endpoint validation schemas
export const CreateEndpointSchema = z.object({
  path: z.string().regex(/^\/api\/[a-z0-9\-\/]+$/),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']),
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  scriptCode: z.string(),
  timeoutSeconds: z.number().min(5).max(300).default(30),
  isActive: z.boolean().default(true),
  config: z.object({
    headers: z.record(z.string(), z.string()).optional(),
    maxRetries: z.number().optional(),
    rateLimit: z.number().optional(),
  }).default({})
});

export const UpdateEndpointSchema = z.object({
  path: z.string().regex(/^\/api\/[a-z0-9\-\/]+$/).optional(),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']).optional(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional().nullable(),
  scriptCode: z.string().optional(),
  timeoutSeconds: z.number().min(5).max(300).optional(),
  isActive: z.boolean().optional(),
  config: z.object({
    headers: z.record(z.string(), z.string()).optional(),
    maxRetries: z.number().optional(),
    rateLimit: z.number().optional(),
  }).optional()
});

export const QueryParamsSchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  pageSize: z.coerce.number().min(1).max(100).default(20).optional(),
  isActive: z.coerce.boolean().optional(),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']).optional(),
  search: z.string().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'name', 'executionCount']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional()
});

// Execution log validation schemas
export const ExecutionLogQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  pageSize: z.coerce.number().min(1).max(100).default(20).optional(),
  endpointId: z.string().uuid().optional(),
  status: z.enum(['success', 'failed', 'timeout']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional()
});

// Validation helper functions
export function validateRequestBody<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): T {
  return schema.parse(data);
}

export function validateQueryParams<T>(
  schema: z.ZodSchema<T>,
  params: unknown
): T {
  return schema.parse(params);
}

export function safeParseRequestBody<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: z.ZodError } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  } else {
    return { success: false, error: result.error };
  }
}

// Type exports
export type CreateEndpointInput = z.infer<typeof CreateEndpointSchema>;
export type UpdateEndpointInput = z.infer<typeof UpdateEndpointSchema>;
export type QueryParams = z.infer<typeof QueryParamsSchema>;
export type ExecutionLogQuery = z.infer<typeof ExecutionLogQuerySchema>;