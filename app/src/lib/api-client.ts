class ApiClient {
  private baseUrl = typeof window === 'undefined' 
    ? `http://localhost:3000/api`  // Server-side: use localhost
    : '/api';  // Client-side: use relative path
  
  private async request<T>(
    path: string, 
    options?: RequestInit
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ 
        message: `HTTP ${response.status}: ${response.statusText}` 
      }));
      throw new Error(error.message || `Request failed: ${response.status}`);
    }
    
    const result = await response.json();
    
    // Handle API response wrapper format { success: boolean, data: T }
    // For endpoints list, the API returns an array directly as data
    // For single endpoint, the API returns the object in data
    if (result && typeof result === 'object' && 'success' in result) {
      if (!result.success) {
        throw new Error(result.error || 'Request failed');
      }
      // Check if this looks like a paginated response
      if (path.includes('/endpoints') && !path.includes('/endpoints/') && Array.isArray(result.data)) {
        // For endpoints list, transform array to paginated response
        return {
          data: result.data,
          pagination: {
            page: 1,
            pageSize: result.data.length,
            total: result.data.length,
            totalPages: 1
          }
        } as T;
      }
      return result.data as T;
    }
    
    return result as T;
  }
  
  async get<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: 'GET' });
  }
  
  async post<T>(path: string, data?: any): Promise<T> {
    return this.request<T>(path, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }
  
  async put<T>(path: string, data?: any): Promise<T> {
    return this.request<T>(path, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }
  
  async patch<T>(path: string, data?: any): Promise<T> {
    return this.request<T>(path, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }
  
  async delete<T = void>(path: string): Promise<T> {
    return this.request<T>(path, { method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();