/**
 * Manual test file for TypeScript types compilation
 * Run with: npx tsc --noEmit app/src/app/api/__tests__/types.test.ts
 */

import type {
  Endpoint,
  ExecutionLog,
  PaginationParams,
  ExecutionRequest,
  ExecutionResult,
  ListParams,
  PaginatedResult,
  EndpointService,
  ExecutionLogService,
  DatabaseEndpoint,
  DatabaseExecutionLog
} from '@/types/api';

import type {
  SuccessResponse,
  ErrorResponse,
  PaginatedResponse
} from '@/app/api/_lib/responses';

// Test Endpoint type
const endpoint: Endpoint = {
  id: 'uuid',
  path: '/api/test',
  method: 'GET',
  name: 'Test Endpoint',
  description: 'A test endpoint',
  scriptCode: 'console.log("test");',
  timeoutSeconds: 30,
  isActive: true,
  config: {
    headers: { 'X-Custom': 'value' },
    maxRetries: 3,
    rateLimit: 100
  },
  lastExecutedAt: '2024-01-01T00:00:00Z',
  executionCount: 0,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z'
};

// Test ExecutionLog type
const log: ExecutionLog = {
  id: 'uuid',
  endpointId: 'uuid',
  endpointPath: '/api/test',
  method: 'GET',
  status: 'success',
  requestData: { params: {} },
  responseData: { data: 'test' },
  errorMessage: undefined,
  errorCode: undefined,
  durationMs: 100,
  consoleLogs: ['log message'],
  createdAt: '2024-01-01T00:00:00Z'
};

// Test PaginationParams type
const pagination: PaginationParams = {
  page: 1,
  pageSize: 20
};

// Test ExecutionRequest type
const request: ExecutionRequest = {
  params: { id: '123' },
  body: { data: 'test' },
  headers: { 'Content-Type': 'application/json' }
};

// Test ExecutionResult type
const result: ExecutionResult = {
  success: true,
  data: { result: 'test' },
  consoleLogs: ['log'],
  durationMs: 100
};

// Test ListParams type
const listParams: ListParams = {
  page: 1,
  pageSize: 20,
  filters: { isActive: true },
  sortBy: 'createdAt',
  sortOrder: 'desc'
};

// Test PaginatedResult type
const paginatedResult: PaginatedResult<Endpoint> = {
  data: [endpoint],
  pagination: {
    page: 1,
    pageSize: 20,
    totalPages: 1,
    totalItems: 1
  }
};

// Test response types
const successResp: SuccessResponse<string> = {
  success: true,
  data: 'test'
};

const errorResp: ErrorResponse = {
  success: false,
  error: {
    code: 'ERROR',
    message: 'Test error',
    timestamp: '2024-01-01T00:00:00Z',
    requestId: 'req_123'
  }
};

const paginatedResp: PaginatedResponse<Endpoint> = {
  success: true,
  data: [endpoint],
  pagination: {
    page: 1,
    pageSize: 20,
    totalPages: 1,
    totalItems: 1
  }
};

// Test database types
const dbEndpoint: DatabaseEndpoint = {
  id: 'uuid',
  path: '/api/test',
  method: 'GET',
  name: 'Test',
  description: null,
  script_code: 'test',
  timeout_seconds: 30,
  is_active: true,
  config: {},
  last_executed_at: null,
  execution_count: 0,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z'
};

const dbLog: DatabaseExecutionLog = {
  id: 'uuid',
  endpoint_id: 'uuid',
  endpoint_path: '/api/test',
  method: 'GET',
  status: 'success',
  request_data: null,
  response_data: null,
  error_message: null,
  error_code: null,
  duration_ms: 100,
  console_logs: null,
  created_at: '2024-01-01T00:00:00Z'
};

console.log('✅ All types compile successfully');
console.log('Run "npx tsc --noEmit app/src/app/api/__tests__/types.test.ts" to verify');