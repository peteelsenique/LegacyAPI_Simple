import { Page, Browser } from 'playwright';

export interface ScriptRequest {
  method: string;
  params: Record<string, any>;
  body: any;
  headers: Record<string, string>;
}

export interface ScriptUtils {
  sleep: (ms: number) => Promise<void>;
  log: (message: string) => void;
  // Data transformation utilities
  parseJSON: (text: string) => any;
  stringifyJSON: (obj: any, pretty?: boolean) => string;
  base64Encode: (text: string) => string;
  base64Decode: (encoded: string) => string;
  formatDate: (date: Date | string, format?: string) => string;
  parseCSV: (text: string, delimiter?: string) => any[][];
  extractNumbers: (text: string) => number[];
  sanitizeHTML: (html: string) => string;
}

export interface EndpointConfig {
  id: string;
  name: string;
  path: string;
}

export interface ScriptConfig {
  timeout: number;
  endpoint: EndpointConfig;
}

export interface ScriptContext {
  request: ScriptRequest;
  page?: Page; // Optional - will be provided when Playwright is involved
  browser?: Browser; // Optional - will be provided when Playwright is involved
  utils: ScriptUtils;
  config: ScriptConfig;
}

export interface ExecutionRequest {
  method: string;
  params?: Record<string, any>;
  body?: any;
  headers?: Record<string, string>;
}

export type ExecutionStatus = 'success' | 'failed' | 'timeout';

export interface ExecutionResult {
  success: boolean;
  status?: ExecutionStatus;
  data?: any;
  error?: {
    message: string;
    code: string;
    stack?: string;
  };
  executionTime: number;
  logs?: string[];
}

export interface SandboxConfig {
  memoryLimitMB?: number;
  timeoutSeconds?: number;
  maxStackSize?: number;
}

export interface ScriptExecutionOptions {
  endpoint: {
    id: string;
    name: string;
    path: string;
    timeoutSeconds: number;
  };
  request: ExecutionRequest;
  page?: Page;
  browser?: Browser;
}