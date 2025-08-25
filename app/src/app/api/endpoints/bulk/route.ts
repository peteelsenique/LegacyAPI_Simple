import { NextRequest } from 'next/server';
import { withErrorHandler } from '@/app/api/_lib/middleware';
import { successResponse } from '@/app/api/_lib/responses';
import { BadRequestError } from '@/app/api/_lib/errors';
import { EndpointRepository } from '@/lib/repositories';
import { getSupabaseServer } from '@/lib/supabase';

// PATCH /api/endpoints/bulk - Bulk update endpoints
export const PATCH = withErrorHandler(async (req: NextRequest) => {
  const body = await req.json();
  const { ids, updates } = body;
  
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    throw BadRequestError('Invalid or empty ids array');
  }
  
  if (!updates || typeof updates !== 'object') {
    throw BadRequestError('Invalid updates object');
  }
  
  // Initialize repository
  const supabase = getSupabaseServer();
  const repository = new EndpointRepository(supabase);
  
  // Perform bulk update
  const updated = await repository.bulkUpdate(ids, updates);
  
  return successResponse({
    message: `Successfully updated ${updated} endpoints`,
    updated
  });
});