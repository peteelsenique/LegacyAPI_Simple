// Core API Types

export interface Endpoint {
  id: string; // UUID format
  path: string; // Pattern: '^/api/[a-z0-9\-/]+$'
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  name: string; // minLength: 1, maxLength: 255
  description?: string; // maxLength: 1000
  scriptCode: string;
  timeoutSeconds: number; // min: 5, max: 300
  isActive: boolean;
  config: {
    headers?: Record<string, string>;
    maxRetries?: number;
    rateLimit?: number;
  };
  lastExecutedAt?: string; // ISO 8601 date-time
  executionCount: number;
  createdAt: string; // ISO 8601 date-time
  updatedAt: string; // ISO 8601 date-time
}

export interface ExecutionLog {
  id: string;
  endpointId: string;
  endpointPath: string;
  method: string;
  status: 'success' | 'failed' | 'timeout';
  requestData?: any;
  responseData?: any;
  errorMessage?: string;
  errorCode?: string;
  durationMs: number;
  consoleLogs?: string[];
  createdAt: string;
}

export interface PaginationParams {
  page?: number; // default: 1
  pageSize?: number; // default: 20, maximum: 100
}

// Request types
export interface ExecutionRequest {
  params?: Record<string, any>;
  body?: any;
  headers?: Record<string, string>;
}

export interface ExecutionResult {
  success: boolean;
  data?: any;
  error?: {
    message: string;
    code?: string;
    details?: any;
  };
  consoleLogs: string[];
  durationMs: number;
}

// Repository types
export interface ListParams extends PaginationParams {
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalPages: number;
    totalItems: number;
  };
}

// Service layer types
export interface EndpointService {
  list(params: ListParams): Promise<PaginatedResult<Endpoint>>;
  getById(id: string): Promise<Endpoint | null>;
  getByPath(path: string, method: string): Promise<Endpoint | null>;
  create(data: Partial<Endpoint>): Promise<Endpoint>;
  update(id: string, data: Partial<Endpoint>): Promise<Endpoint>;
  delete(id: string): Promise<void>;
  execute(id: string, request: ExecutionRequest): Promise<ExecutionResult>;
}

export interface ExecutionLogService {
  list(params: ListParams & { endpointId?: string }): Promise<PaginatedResult<ExecutionLog>>;
  getById(id: string): Promise<ExecutionLog | null>;
  create(data: Partial<ExecutionLog>): Promise<ExecutionLog>;
  getByEndpoint(endpointId: string, params: ListParams): Promise<PaginatedResult<ExecutionLog>>;
  cleanup(olderThanDays: number): Promise<number>;
}

// API Response types (re-export from responses for convenience)
export type { SuccessResponse, ErrorResponse, PaginatedResponse } from '@/app/api/_lib/responses';

// Database types (matching Supabase schema)
export interface DatabaseEndpoint {
  id: string;
  path: string;
  method: string;
  name: string;
  description: string | null;
  script_code: string;
  timeout_seconds: number;
  is_active: boolean;
  config: Record<string, any>;
  last_executed_at: string | null;
  execution_count: number;
  created_at: string;
  updated_at: string;
}

export interface DatabaseExecutionLog {
  id: string;
  endpoint_id: string;
  endpoint_path: string;
  method: string;
  status: string;
  request_data: Record<string, any> | null;
  response_data: Record<string, any> | null;
  error_message: string | null;
  error_code: string | null;
  duration_ms: number | null;
  console_logs: string[] | null;
  created_at: string;
}

// Type conversion utilities
export function dbEndpointToEndpoint(db: DatabaseEndpoint): Endpoint {
  return {
    id: db.id,
    path: db.path,
    method: db.method as Endpoint['method'],
    name: db.name,
    description: db.description || undefined,
    scriptCode: db.script_code,
    timeoutSeconds: db.timeout_seconds,
    isActive: db.is_active,
    config: db.config || {},
    lastExecutedAt: db.last_executed_at || undefined,
    executionCount: db.execution_count,
    createdAt: db.created_at,
    updatedAt: db.updated_at
  };
}

export function endpointToDbEndpoint(endpoint: Partial<Endpoint>): Partial<DatabaseEndpoint> {
  const db: any = {};
  
  if (endpoint.id !== undefined) db.id = endpoint.id;
  if (endpoint.path !== undefined) db.path = endpoint.path;
  if (endpoint.method !== undefined) db.method = endpoint.method;
  if (endpoint.name !== undefined) db.name = endpoint.name;
  if (endpoint.description !== undefined) db.description = endpoint.description || null;
  if (endpoint.scriptCode !== undefined) db.script_code = endpoint.scriptCode;
  if (endpoint.timeoutSeconds !== undefined) db.timeout_seconds = endpoint.timeoutSeconds;
  if (endpoint.isActive !== undefined) db.is_active = endpoint.isActive;
  if (endpoint.config !== undefined) db.config = endpoint.config;
  
  return db;
}

export function dbExecutionLogToExecutionLog(db: DatabaseExecutionLog): ExecutionLog {
  return {
    id: db.id,
    endpointId: db.endpoint_id,
    endpointPath: db.endpoint_path,
    method: db.method,
    status: db.status as ExecutionLog['status'],
    requestData: db.request_data,
    responseData: db.response_data,
    errorMessage: db.error_message || undefined,
    errorCode: db.error_code || undefined,
    durationMs: db.duration_ms || 0,
    consoleLogs: db.console_logs || undefined,
    createdAt: db.created_at
  };
}