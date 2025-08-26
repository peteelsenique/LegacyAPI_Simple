import { SupabaseClient } from '@supabase/supabase-js';
import { BaseRepository } from './base.repository';
import { 
  Endpoint, 
  DatabaseEndpoint, 
  dbEndpointToEndpoint, 
  endpointToDbEndpoint,
  ListParams,
  PaginatedResult
} from '@/types/api';
import { DatabaseError, ApiError } from '@/app/api/_lib/errors';

export class EndpointRepository extends BaseRepository<Endpoint, DatabaseEndpoint> {
  constructor(supabase: SupabaseClient) {
    super(supabase, 'endpoints');
  }

  protected mapFromDatabase(dbItem: DatabaseEndpoint): Endpoint {
    return dbEndpointToEndpoint(dbItem);
  }

  protected mapToDatabase(item: Partial<Endpoint>): Partial<DatabaseEndpoint> {
    return endpointToDbEndpoint(item);
  }

  // Additional methods specific to endpoints
  async findByPath(path: string, method: string): Promise<Endpoint | null> {
    return this.findByPathAndMethod(path, method);
  }

  async findByPathAndMethod(path: string, method: string): Promise<Endpoint | null> {
    try {
      const { data, error } = await this.supabase
        .from(this.tableName)
        .select('*')
        .eq('path', path)
        .eq('method', method)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows returned
          return null;
        }
        throw DatabaseError('Failed to fetch endpoint by path and method', error);
      }

      return data ? this.mapFromDatabase(data) : null;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw DatabaseError('Unexpected error fetching endpoint by path', error);
    }
  }

  async findActive(params: ListParams): Promise<PaginatedResult<Endpoint>> {
    const filters = {
      ...params.filters,
      is_active: true
    };
    
    return this.findAll({ ...params, filters });
  }

  async updateExecutionStats(id: string): Promise<void> {
    try {
      const { error } = await this.supabase.rpc('update_execution_stats', {
        endpoint_id: id
      });

      if (error) {
        // If the RPC doesn't exist, fall back to manual update
        const { error: updateError } = await this.supabase
          .from(this.tableName)
          .update({
            last_executed_at: new Date().toISOString(),
            execution_count: this.supabase.raw('execution_count + 1')
          })
          .eq('id', id);

        if (updateError) {
          throw DatabaseError('Failed to update execution stats', updateError);
        }
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
      // Non-critical error, log but don't throw
      console.error('Failed to update execution stats:', error);
    }
  }

  async toggleActive(id: string, isActive: boolean): Promise<Endpoint> {
    return this.update(id, { isActive });
  }

  async bulkUpdate(ids: string[], updates: Partial<Endpoint>): Promise<number> {
    try {
      const dbUpdates = this.mapToDatabase(updates);
      const { data, error } = await this.supabase
        .from(this.tableName)
        .update(dbUpdates)
        .in('id', ids)
        .select();

      if (error) {
        throw DatabaseError('Failed to bulk update endpoints', error);
      }

      return data?.length || 0;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw DatabaseError('Unexpected error during bulk update', error);
    }
  }

  // Override findAll to handle endpoint-specific filters
  async findAll(params: ListParams): Promise<PaginatedResult<Endpoint>> {
    const { 
      page = 1, 
      pageSize = 20, 
      filters = {}, 
      sortBy = 'created_at', 
      sortOrder = 'desc' 
    } = params;

    try {
      // Start building the query
      let query = this.supabase
        .from(this.tableName)
        .select('*', { count: 'exact' });

      // Apply filters with proper field mapping
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          // Map camelCase to snake_case for database fields
          const dbKey = this.mapFieldToDatabase(key);
          if (key === 'search' && typeof value === 'string') {
            // Special handling for search - search in name, path, and description
            query = query.or(`name.ilike.%${value}%,path.ilike.%${value}%,description.ilike.%${value}%`);
          } else {
            query = query.eq(dbKey, value);
          }
        }
      });

      // Map sortBy field to database field
      const dbSortBy = this.mapFieldToDatabase(sortBy);
      query = query.order(dbSortBy, { ascending: sortOrder === 'asc' });

      // Apply pagination
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        throw DatabaseError('Failed to fetch endpoints', error);
      }

      const totalItems = count || 0;
      const totalPages = Math.ceil(totalItems / pageSize);

      return {
        data: (data || []).map(item => this.mapFromDatabase(item)),
        pagination: {
          page,
          pageSize,
          totalPages,
          totalItems
        }
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw DatabaseError('Unexpected error fetching endpoints', error);
    }
  }

  private mapFieldToDatabase(field: string): string {
    const fieldMap: Record<string, string> = {
      isActive: 'is_active',
      scriptCode: 'script_code',
      timeoutSeconds: 'timeout_seconds',
      lastExecutedAt: 'last_executed_at',
      executionCount: 'execution_count',
      createdAt: 'created_at',
      updatedAt: 'updated_at'
    };
    
    return fieldMap[field] || field;
  }
}