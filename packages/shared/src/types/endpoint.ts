export interface TestExample {
  id: string;
  name: string;
  description?: string;
  testData: {
    params?: Record<string, any>;
    body?: any;
    headers?: Record<string, string>;
  };
  expectedStatus?: number;
  createdAt: Date | string;
}

export interface Endpoint {
  id: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  name: string;
  description?: string;
  scriptCode: string;
  timeoutSeconds: number;
  isActive: boolean;
  config?: {
    headers?: Record<string, string>;
    maxRetries?: number;
    rateLimit?: {
      requests: number;
      windowMs: number;
    };
  };
  templateId?: string;
  templateParams?: Record<string, any>;
  testExamples?: TestExample[];
  lastExecutedAt?: Date | string;
  executionCount: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface CreateEndpointDto {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  name: string;
  description?: string;
  scriptCode: string;
  timeoutSeconds?: number;
  isActive?: boolean;
  config?: Endpoint['config'];
  templateId?: string;
  templateParams?: Record<string, any>;
}

export interface UpdateEndpointDto extends Partial<CreateEndpointDto> {}

export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  method?: Endpoint['method'];
  isActive?: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface TestEndpointRequest {
  scriptCode: string;
  timeoutSeconds: number;
  testData: {
    params?: Record<string, any>;
    body?: any;
    headers?: Record<string, string>;
  };
}

export interface TestResult {
  status: 'success' | 'failed' | 'timeout';
  responseData?: any;
  errorMessage?: string;
  errorCode?: string;
  durationMs: number;
  consoleLogs?: string[];
  httpStatus?: number;
  headers?: Record<string, string>;
}