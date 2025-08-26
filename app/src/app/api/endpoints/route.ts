import { NextRequest } from 'next/server';
import { withErrorHandler } from '@/app/api/_lib/middleware';
import { 
  successResponse, 
  paginatedResponse, 
  createdResponse 
} from '@/app/api/_lib/responses';
import { 
  NotFoundError,
  BadRequestError
} from '@/app/api/_lib/errors';
import { 
  CreateEndpointSchema, 
  QueryParamsSchema,
  validateRequestBody,
  validateQueryParams
} from '@/app/api/_lib/validation';
import { EndpointRepository } from '@/lib/repositories';
import { getSupabaseServer } from '@/lib/supabase';
import { validationService } from '@/services/validation.service';

// GET /api/endpoints - List all endpoints with pagination
export const GET = withErrorHandler(async (req: NextRequest) => {
  // Parse and validate query parameters
  const searchParams = Object.fromEntries(req.nextUrl.searchParams);
  const queryParams = validateQueryParams(QueryParamsSchema, searchParams);
  
  // Initialize repository
  const supabase = getSupabaseServer();
  const repository = new EndpointRepository(supabase);
  
  // Fetch endpoints with pagination and filters
  const result = await repository.findAll({
    page: queryParams.page,
    pageSize: queryParams.pageSize,
    filters: {
      isActive: queryParams.isActive,
      method: queryParams.method,
      search: queryParams.search
    },
    sortBy: queryParams.sortBy || 'createdAt',
    sortOrder: queryParams.sortOrder || 'desc'
  });
  
  // Return paginated response
  return paginatedResponse(
    result.data,
    result.pagination.page,
    result.pagination.pageSize,
    result.pagination.totalItems
  );
});

// POST /api/endpoints - Create a new endpoint
export const POST = withErrorHandler(async (req: NextRequest) => {
  // Parse and validate request body
  const body = await req.json();
  const data = validateRequestBody(CreateEndpointSchema, body);
  
  // Initialize repository
  const supabase = getSupabaseServer();
  const repository = new EndpointRepository(supabase);
  
  // Check if endpoint with same path and method already exists
  const existing = await repository.findByPath(data.path, data.method);
  if (existing) {
    throw BadRequestError(
      `Endpoint with path ${data.path} and method ${data.method} already exists`
    );
  }
  
  // Validate JavaScript syntax
  const syntaxErrors = await validationService.validateJavaScript(data.scriptCode);
  const realErrors = syntaxErrors.filter(e => !e.startsWith('Warning:'));
  if (realErrors.length > 0) {
    throw BadRequestError('Invalid JavaScript syntax', realErrors);
  }
  
  // Create the endpoint
  const endpoint = await repository.create(data);
  
  // Return created response
  return createdResponse(endpoint);
});