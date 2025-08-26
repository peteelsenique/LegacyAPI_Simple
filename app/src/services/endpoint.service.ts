import { apiClient } from '@/lib/api-client';
import {
  Endpoint,
  CreateEndpointDto,
  UpdateEndpointDto,
  ListParams,
  PaginatedResponse,
  TestEndpointRequest,
  TestResult,
  TestExample,
} from '@legacyapi/shared/types';

export class EndpointService {
  async list(params?: ListParams): Promise<PaginatedResponse<Endpoint>> {
    const searchParams = new URLSearchParams();
    
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.pageSize) searchParams.append('pageSize', params.pageSize.toString());
    if (params?.search) searchParams.append('search', params.search);
    if (params?.method) searchParams.append('method', params.method);
    if (params?.isActive !== undefined) {
      searchParams.append('isActive', params.isActive.toString());
    }
    
    const query = searchParams.toString();
    const path = query ? `/endpoints?${query}` : '/endpoints';
    
    return apiClient.get<PaginatedResponse<Endpoint>>(path);
  }
  
  async get(id: string): Promise<Endpoint> {
    return apiClient.get<Endpoint>(`/endpoints/${id}`);
  }
  
  async getById(id: string): Promise<Endpoint> {
    return this.get(id);
  }
  
  async create(data: CreateEndpointDto): Promise<Endpoint> {
    return apiClient.post<Endpoint>('/endpoints', data);
  }
  
  async update(id: string, data: UpdateEndpointDto): Promise<Endpoint> {
    return apiClient.put<Endpoint>(`/endpoints/${id}`, data);
  }
  
  async delete(id: string): Promise<void> {
    return apiClient.delete(`/endpoints/${id}`);
  }
  
  async bulkUpdate(ids: string[], updates: Partial<Endpoint>): Promise<void> {
    return apiClient.patch('/endpoints/bulk', { ids, updates });
  }
  
  async testEndpoint(data: TestEndpointRequest): Promise<TestResult> {
    return apiClient.post<TestResult>('/endpoints/test', data);
  }
  
  async saveTestExample(endpointId: string, example: TestExample): Promise<Endpoint> {
    const endpoint = await this.get(endpointId);
    const testExamples = endpoint.testExamples || [];
    
    if (testExamples.length >= 5) {
      throw new Error('Maximum of 5 test examples allowed per endpoint');
    }
    
    testExamples.push(example);
    
    return this.update(endpointId, { testExamples } as UpdateEndpointDto);
  }
  
  async deleteTestExample(endpointId: string, exampleId: string): Promise<Endpoint> {
    const endpoint = await this.get(endpointId);
    const testExamples = (endpoint.testExamples || []).filter(e => e.id !== exampleId);
    
    return this.update(endpointId, { testExamples } as UpdateEndpointDto);
  }
  
  // Keeping old method for backward compatibility
  async testExecute(script: string, testData: any): Promise<any> {
    return apiClient.post('/endpoints/test', { script, testData });
  }
}

export const endpointService = new EndpointService();