import { NextRequest } from 'next/server';
import { withErrorHandler } from '@/app/api/_lib/middleware';
import { 
  successResponse, 
  noContentResponse 
} from '@/app/api/_lib/responses';
import { 
  NotFoundError,
  BadRequestError
} from '@/app/api/_lib/errors';
import { 
  UpdateEndpointSchema,
  validateRequestBody
} from '@/app/api/_lib/validation';
import { EndpointRepository } from '@/lib/repositories';
import { getSupabaseServer } from '@/lib/supabase';
import { validationService } from '@/services/validation.service';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/endpoints/[id] - Get a single endpoint by ID
export const GET = withErrorHandler(async (req: NextRequest, context: RouteParams) => {
  const { id } = await context.params;
  
  // Initialize repository
  const supabase = getSupabaseServer();
  const repository = new EndpointRepository(supabase);
  
  // Fetch the endpoint
  const endpoint = await repository.findById(id);
  
  if (!endpoint) {
    throw NotFoundError('Endpoint');
  }
  
  return successResponse(endpoint);
});

// PUT /api/endpoints/[id] - Update an endpoint
export const PUT = withErrorHandler(async (req: NextRequest, context: RouteParams) => {
  const { id } = await context.params;
  
  // Parse and validate request body
  const body = await req.json();
  const data = validateRequestBody(UpdateEndpointSchema, body);
  
  // Initialize repository
  const supabase = getSupabaseServer();
  const repository = new EndpointRepository(supabase);
  
  // Check if endpoint exists
  const existing = await repository.findById(id);
  if (!existing) {
    throw new NotFoundError('Endpoint');
  }
  
  // If path or method is being changed, check for conflicts
  if (data.path || data.method) {
    const newPath = data.path || existing.path;
    const newMethod = data.method || existing.method;
    
    if (newPath !== existing.path || newMethod !== existing.method) {
      const conflict = await repository.findByPath(newPath, newMethod);
      if (conflict && conflict.id !== id) {
        throw BadRequestError(
          `Endpoint with path ${newPath} and method ${newMethod} already exists`
        );
      }
    }
  }
  
  // Validate JavaScript syntax if scriptCode is being updated
  if (data.scriptCode) {
    const syntaxErrors = await validationService.validateJavaScript(data.scriptCode);
    const realErrors = syntaxErrors.filter(e => !e.startsWith('Warning:'));
    if (realErrors.length > 0) {
      throw BadRequestError('Invalid JavaScript syntax', realErrors);
    }
  }
  
  // Update the endpoint (convert null description to undefined)
  const updateData = {
    ...data,
    description: data.description === null ? undefined : data.description
  };
  const updated = await repository.update(id, updateData);
  
  return successResponse(updated);
});

// DELETE /api/endpoints/[id] - Soft delete an endpoint
export const DELETE = withErrorHandler(async (req: NextRequest, context: RouteParams) => {
  const { id } = await context.params;
  
  // Initialize repository
  const supabase = getSupabaseServer();
  const repository = new EndpointRepository(supabase);
  
  // Check if endpoint exists
  const existing = await repository.findById(id);
  if (!existing) {
    throw new NotFoundError('Endpoint');
  }
  
  // Soft delete the endpoint (set isActive to false)
  await repository.update(id, { isActive: false });
  
  return noContentResponse();
});