import { SupabaseClient } from '@supabase/supabase-js';
import { BaseRepository } from './base.repository';
import { 
  ExecutionLog, 
  DatabaseExecutionLog, 
  dbExecutionLogToExecutionLog,
  ListParams,
  PaginatedResult
} from '@/types/api';
import { DatabaseError } from '@/app/api/_lib/errors';

export class ExecutionLogRepository extends BaseRepository<ExecutionLog, DatabaseExecutionLog> {
  constructor(supabase: SupabaseClient) {
    super(supabase, 'execution_logs');
  }

  protected mapFromDatabase(dbItem: DatabaseExecutionLog): ExecutionLog {
    return dbExecutionLogToExecutionLog(dbItem);
  }

  protected mapToDatabase(item: Partial<ExecutionLog>): Partial<DatabaseExecutionLog> {
    const db: any = {};
    
    if (item.id !== undefined) db.id = item.id;
    if (item.endpointId !== undefined) db.endpoint_id = item.endpointId;
    if (item.endpointPath !== undefined) db.endpoint_path = item.endpointPath;
    if (item.method !== undefined) db.method = item.method;
    if (item.status !== undefined) db.status = item.status;
    if (item.requestData !== undefined) db.request_data = item.requestData;
    if (item.responseData !== undefined) db.response_data = item.responseData;
    if (item.errorMessage !== undefined) db.error_message = item.errorMessage;
    if (item.errorCode !== undefined) db.error_code = item.errorCode;
    if (item.durationMs !== undefined) db.duration_ms = item.durationMs;
    if (item.consoleLogs !== undefined) db.console_logs = item.consoleLogs;
    
    return db;
  }

  // Get logs for a specific endpoint
  async findByEndpoint(endpointId: string, params: ListParams): Promise<PaginatedResult<ExecutionLog>> {
    const filters = {
      ...params.filters,
      endpoint_id: endpointId
    };
    
    return this.findAll({ ...params, filters });
  }

  // Get logs by status
  async findByStatus(
    status: 'success' | 'failed' | 'timeout', 
    params: ListParams
  ): Promise<PaginatedResult<ExecutionLog>> {
    const filters = {
      ...params.filters,
      status
    };
    
    return this.findAll({ ...params, filters });
  }

  // Get recent logs
  async findRecent(limit: number = 10): Promise<ExecutionLog[]> {
    try {
      const { data, error } = await this.supabase
        .from(this.tableName)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw new DatabaseError('Failed to fetch recent logs', error);
      }

      return (data || []).map(item => this.mapFromDatabase(item));
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError('Unexpected error fetching recent logs', error);
    }
  }

  // Clean up old logs
  async cleanup(olderThanDays: number): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);
      
      const { data, error } = await this.supabase
        .from(this.tableName)
        .delete()
        .lt('created_at', cutoffDate.toISOString())
        .select('id');

      if (error) {
        throw new DatabaseError('Failed to cleanup old logs', error);
      }

      return data?.length || 0;
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError('Unexpected error cleaning up logs', error);
    }
  }

  // Override findAll to handle log-specific filters
  async findAll(params: ListParams): Promise<PaginatedResult<ExecutionLog>> {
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
          
          if (key === 'startDate' && typeof value === 'string') {
            query = query.gte('created_at', value);
          } else if (key === 'endDate' && typeof value === 'string') {
            query = query.lte('created_at', value);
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
        throw new DatabaseError('Failed to fetch execution logs', error);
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
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError('Unexpected error fetching execution logs', error);
    }
  }

  private mapFieldToDatabase(field: string): string {
    const fieldMap: Record<string, string> = {
      endpointId: 'endpoint_id',
      endpointPath: 'endpoint_path',
      requestData: 'request_data',
      responseData: 'response_data',
      errorMessage: 'error_message',
      errorCode: 'error_code',
      durationMs: 'duration_ms',
      consoleLogs: 'console_logs',
      createdAt: 'created_at'
    };
    
    return fieldMap[field] || field;
  }
}