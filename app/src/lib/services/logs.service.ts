import type { 
  ExecutionLog, 
  LogFilters, 
  PaginatedResponse 
} from '@/../../packages/shared/src/types/logs.types';

export class LogsService {
  private baseUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

  async fetchLogs(filters: LogFilters = {}): Promise<PaginatedResponse<ExecutionLog>> {
    try {
      const params = new URLSearchParams();
      
      // Add filters to query params
      if (filters.page) params.set('page', String(filters.page));
      if (filters.limit) params.set('limit', String(filters.limit));
      if (filters.endpointId) params.set('endpointId', filters.endpointId);
      
      // Filter out invalid status values
      if (filters.status?.length) {
        const validStatuses = ['success', 'failed', 'timeout'];
        const filteredStatuses = filters.status.filter(s => validStatuses.includes(s));
        if (filteredStatuses.length > 0) {
          params.set('status', filteredStatuses.join(','));
        }
      }
      
      if (filters.startDate) params.set('startDate', filters.startDate.toISOString());
      if (filters.endDate) params.set('endDate', filters.endDate.toISOString());
      if (filters.search) params.set('search', filters.search);

      const response = await fetch(`${this.baseUrl}/logs?${params.toString()}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = typeof errorData.error === 'object' 
          ? errorData.error.message || JSON.stringify(errorData.error)
          : errorData.error || `Failed to fetch logs: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch logs');
      }

      // Transform dates back to Date objects
      if (result.data?.items) {
        result.data.items = result.data.items.map((log: any) => ({
          ...log,
          createdAt: new Date(log.createdAt),
        }));
      }

      return result.data;
    } catch (error) {
      console.error('LogsService.fetchLogs error:', error);
      throw error;
    }
  }

  async fetchAllLogs(filters: LogFilters = {}): Promise<ExecutionLog[]> {
    const allLogs: ExecutionLog[] = [];
    let page = 1;
    let hasMore = true;
    
    while (hasMore) {
      const response = await this.fetchLogs({
        ...filters,
        page,
        limit: 100, // Max per request
      });
      
      allLogs.push(...response.items);
      
      hasMore = page < response.pagination.totalPages;
      page++;
      
      // Safety check to prevent infinite loops
      if (page > 100) {
        console.warn('Reached maximum page limit in fetchAllLogs');
        break;
      }
    }
    
    return allLogs;
  }

  async exportLogsToCSV(filters: LogFilters = {}): Promise<string> {
    const logs = await this.fetchAllLogs(filters);
    
    if (logs.length === 0) {
      return '';
    }

    // Define CSV headers
    const headers = [
      'Timestamp',
      'Endpoint',
      'Method',
      'Status',
      'Duration (ms)',
      'Error Code',
      'Error Message',
      'Request Data',
      'Response Data',
    ];

    // Format logs for CSV
    const rows = logs.map(log => [
      new Date(log.createdAt).toISOString(),
      log.endpointPath,
      log.method,
      log.status,
      log.durationMs.toString(),
      log.errorCode || '',
      log.errorMessage ? `"${log.errorMessage.replace(/"/g, '""')}"` : '',
      log.requestData ? `"${JSON.stringify(log.requestData).replace(/"/g, '""')}"` : '',
      log.responseData ? `"${JSON.stringify(log.responseData).replace(/"/g, '""')}"` : '',
    ]);

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n');

    return csvContent;
  }

  async retryFetchLogs(
    filters: LogFilters = {},
    maxRetries: number = 3,
    delayMs: number = 1000
  ): Promise<PaginatedResponse<ExecutionLog>> {
    let lastError: Error | undefined;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.fetchLogs(filters);
      } catch (error) {
        lastError = error as Error;
        console.warn(`LogsService.fetchLogs attempt ${attempt} failed:`, error);
        
        if (attempt < maxRetries) {
          // Exponential backoff
          await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
        }
      }
    }
    
    throw lastError || new Error('Failed to fetch logs after retries');
  }
}

// Export singleton instance
export const logsService = new LogsService();