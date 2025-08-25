import { getSupabaseServer } from '@/lib/supabase';
import type { ExecutionLog, ExecutionLogInsert } from '@/types/database';

export class ExecutionLogRepository {
  private supabase = getSupabaseServer();

  async findAll(params?: {
    endpointId?: string;
    page?: number;
    pageSize?: number;
    status?: 'success' | 'failed' | 'timeout';
    startDate?: string;
    endDate?: string;
  }) {
    const page = params?.page || 1;
    const pageSize = params?.pageSize || 20;
    
    let query = this.supabase
      .from('execution_logs')
      .select('*', { count: 'exact' });

    // Apply filters
    if (params?.endpointId) {
      query = query.eq('endpoint_id', params.endpointId);
    }
    
    if (params?.status) {
      query = query.eq('status', params.status);
    }
    
    if (params?.startDate) {
      query = query.gte('created_at', params.startDate);
    }
    
    if (params?.endDate) {
      query = query.lte('created_at', params.endDate);
    }

    // Apply pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    
    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      console.error('Error fetching execution logs:', error);
      throw error;
    }

    return {
      data: data as ExecutionLog[],
      pagination: {
        page,
        pageSize,
        totalItems: count || 0,
        totalPages: Math.ceil((count || 0) / pageSize),
      },
    };
  }

  async findById(id: string) {
    const { data, error } = await this.supabase
      .from('execution_logs')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching execution log by id:', error);
      throw error;
    }

    return data as ExecutionLog;
  }

  async create(log: ExecutionLogInsert) {
    const { data, error } = await this.supabase
      .from('execution_logs')
      .insert(log)
      .select()
      .single();

    if (error) {
      console.error('Error creating execution log:', error);
      throw error;
    }

    return data as ExecutionLog;
  }

  async getStatsByEndpoint(endpointId: string, days: number = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const { data, error } = await this.supabase
      .from('execution_logs')
      .select('status, created_at, duration_ms')
      .eq('endpoint_id', endpointId)
      .gte('created_at', startDate.toISOString());

    if (error) {
      console.error('Error fetching execution stats:', error);
      throw error;
    }

    // Calculate statistics
    const stats = {
      total: data.length,
      success: 0,
      failed: 0,
      timeout: 0,
      avgDuration: 0,
      minDuration: Number.MAX_VALUE,
      maxDuration: 0,
    };

    let totalDuration = 0;
    let durationCount = 0;

    data.forEach((log) => {
      // Count by status
      if (log.status === 'success') stats.success++;
      else if (log.status === 'failed') stats.failed++;
      else if (log.status === 'timeout') stats.timeout++;

      // Calculate duration stats
      if (log.duration_ms !== null) {
        totalDuration += log.duration_ms;
        durationCount++;
        stats.minDuration = Math.min(stats.minDuration, log.duration_ms);
        stats.maxDuration = Math.max(stats.maxDuration, log.duration_ms);
      }
    });

    if (durationCount > 0) {
      stats.avgDuration = Math.round(totalDuration / durationCount);
    }
    
    if (stats.minDuration === Number.MAX_VALUE) {
      stats.minDuration = 0;
    }

    return stats;
  }

  async getRecentLogs(limit: number = 10) {
    const { data, error } = await this.supabase
      .from('execution_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching recent logs:', error);
      throw error;
    }

    return data as ExecutionLog[];
  }

  async deleteOldLogs(daysToKeep: number = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    const { error } = await this.supabase
      .from('execution_logs')
      .delete()
      .lt('created_at', cutoffDate.toISOString());

    if (error) {
      console.error('Error deleting old logs:', error);
      throw error;
    }

    return true;
  }
}