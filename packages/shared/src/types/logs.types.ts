export interface ExecutionLog {
  id: string;
  endpointId: string;
  endpointPath: string;
  method: string;
  status: 'success' | 'failed' | 'timeout';
  requestData: {
    params?: Record<string, any>;
    body?: any;
    headers?: Record<string, string>;
  };
  responseData?: any;
  errorMessage?: string;
  errorCode?: string;
  durationMs: number;
  consoleLogs?: string[];
  createdAt: Date;
}

export interface LogFilters {
  page?: number;
  limit?: number;
  endpointId?: string;
  status?: string[];
  startDate?: Date;
  endDate?: Date;
  search?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}