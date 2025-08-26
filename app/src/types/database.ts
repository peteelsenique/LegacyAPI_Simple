// Database types matching the schema from the story
export interface Database {
  public: {
    Tables: {
      endpoints: {
        Row: {
          id: string;
          path: string;
          method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
          name: string;
          description: string | null;
          script_code: string;
          timeout_seconds: number;
          is_active: boolean;
          config: {
            headers?: Record<string, string>;
            maxRetries?: number;
            rateLimit?: {
              requests: number;
              windowMs: number;
            };
          };
          last_executed_at: string | null;
          execution_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['endpoints']['Row'], 'id' | 'created_at' | 'updated_at' | 'last_executed_at' | 'execution_count'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          last_executed_at?: string | null;
          execution_count?: number;
        };
        Update: Partial<Database['public']['Tables']['endpoints']['Insert']>;
      };
      execution_logs: {
        Row: {
          id: string;
          endpoint_id: string;
          endpoint_path: string;
          method: string;
          status: 'running' | 'success' | 'failed' | 'timeout';
          request_data: {
            params?: Record<string, any>;
            body?: any;
            headers?: Record<string, string>;
          } | null;
          response_data: any;
          error_message: string | null;
          error_code: string | null;
          duration_ms: number | null;
          console_logs: string[] | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['execution_logs']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['execution_logs']['Insert']>;
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
}

// Type exports for convenience
export type Endpoint = Database['public']['Tables']['endpoints']['Row'];
export type EndpointInsert = Database['public']['Tables']['endpoints']['Insert'];
export type EndpointUpdate = Database['public']['Tables']['endpoints']['Update'];

export type ExecutionLog = Database['public']['Tables']['execution_logs']['Row'];
export type ExecutionLogInsert = Database['public']['Tables']['execution_logs']['Insert'];
export type ExecutionLogUpdate = Database['public']['Tables']['execution_logs']['Update'];