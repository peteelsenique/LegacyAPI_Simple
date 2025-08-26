import { SupabaseClient } from '@supabase/supabase-js';
import { BaseRepository } from './base.repository';
import { DatabaseError } from '@/app/api/_lib/errors';

export interface ExecutionLog {
  id?: string;
  endpointId: string;
  endpointPath?: string;
  method?: string;
  status: 'running' | 'success' | 'failed' | 'timeout';
  requestData?: any;
  responseData?: any;
  errorMessage?: string;
  errorCode?: string;
  durationMs?: number;
  consoleLogs?: string[];
  createdAt?: Date;
}

export interface DatabaseExecutionLog {
  id: string;
  endpoint_id: string;
  endpoint_path: string;
  method: string;
  status: 'running' | 'success' | 'failed' | 'timeout';
  request_data?: any;
  response_data?: any;
  error_message?: string;
  error_code?: string;
  duration_ms?: number;
  console_logs?: string[];
  created_at: string;
}

export class ExecutionLogRepository extends BaseRepository<ExecutionLog, DatabaseExecutionLog> {
  constructor(supabase: SupabaseClient) {
    super(supabase, 'execution_logs');
  }

  protected mapFromDatabase(dbItem: DatabaseExecutionLog): ExecutionLog {
    return {
      id: dbItem.id,
      endpointId: dbItem.endpoint_id,
      endpointPath: dbItem.endpoint_path,
      method: dbItem.method,
      status: dbItem.status,
      requestData: dbItem.request_data,
      responseData: dbItem.response_data,
      errorMessage: dbItem.error_message,
      errorCode: dbItem.error_code,
      durationMs: dbItem.duration_ms,
      consoleLogs: dbItem.console_logs,
      createdAt: new Date(dbItem.created_at)
    };
  }

  protected mapToDatabase(item: Partial<ExecutionLog>): Partial<DatabaseExecutionLog> {
    const dbItem: Partial<DatabaseExecutionLog> = {};

    if (item.endpointId !== undefined) dbItem.endpoint_id = item.endpointId;
    if (item.endpointPath !== undefined) dbItem.endpoint_path = item.endpointPath;
    if (item.method !== undefined) dbItem.method = item.method;
    if (item.status !== undefined) dbItem.status = item.status;
    if (item.requestData !== undefined) dbItem.request_data = item.requestData;
    if (item.responseData !== undefined) dbItem.response_data = item.responseData;
    if (item.errorMessage !== undefined) dbItem.error_message = item.errorMessage;
    if (item.errorCode !== undefined) dbItem.error_code = item.errorCode;
    if (item.durationMs !== undefined) dbItem.duration_ms = item.durationMs;
    if (item.consoleLogs !== undefined) dbItem.console_logs = item.consoleLogs;

    return dbItem;
  }

  async create(log: Omit<ExecutionLog, 'id'>): Promise<ExecutionLog> {
    try {
      const dbLog = this.mapToDatabase(log);
      
      const { data, error } = await this.supabase
        .from(this.tableName)
        .insert(dbLog)
        .select()
        .single();

      if (error) {
        throw new DatabaseError('Failed to create execution log', error);
      }

      return this.mapFromDatabase(data);
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError('Unexpected error creating execution log', error);
    }
  }

  async update(id: string, updates: Partial<ExecutionLog>): Promise<ExecutionLog> {
    try {
      const dbUpdates = this.mapToDatabase(updates);
      
      const { data, error } = await this.supabase
        .from(this.tableName)
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw new DatabaseError('Failed to update execution log', error);
      }

      return this.mapFromDatabase(data);
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError('Unexpected error updating execution log', error);
    }
  }

  async findByEndpointId(
    endpointId: string,
    limit: number = 100
  ): Promise<ExecutionLog[]> {
    try {
      const { data, error } = await this.supabase
        .from(this.tableName)
        .select('*')
        .eq('endpoint_id', endpointId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw new DatabaseError('Failed to fetch execution logs', error);
      }

      return (data || []).map(item => this.mapFromDatabase(item));
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError('Unexpected error fetching execution logs', error);
    }
  }

  async getStats(endpointId?: string): Promise<{
    total: number;
    success: number;
    failed: number;
    timeout: number;
    averageDuration: number;
  }> {
    try {
      let query = this.supabase
        .from(this.tableName)
        .select('status, duration_ms');

      if (endpointId) {
        query = query.eq('endpoint_id', endpointId);
      }

      const { data, error } = await query;

      if (error) {
        throw new DatabaseError('Failed to fetch execution stats', error);
      }

      const stats = {
        total: 0,
        success: 0,
        failed: 0,
        timeout: 0,
        averageDuration: 0
      };

      if (data && data.length > 0) {
        stats.total = data.length;
        let totalDuration = 0;
        let durationCount = 0;

        for (const log of data) {
          if (log.status === 'success') stats.success++;
          else if (log.status === 'failed') stats.failed++;
          else if (log.status === 'timeout') stats.timeout++;

          if (log.duration_ms) {
            totalDuration += log.duration_ms;
            durationCount++;
          }
        }

        stats.averageDuration = durationCount > 0 ? totalDuration / durationCount : 0;
      }

      return stats;
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError('Unexpected error fetching execution stats', error);
    }
  }
}