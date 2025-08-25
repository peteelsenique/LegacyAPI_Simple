import { getSupabaseServer } from '@/lib/supabase';
import type { Endpoint, EndpointInsert, EndpointUpdate } from '@/types/database';

export class EndpointRepository {
  private supabase = getSupabaseServer();

  async findAll(params?: {
    page?: number;
    pageSize?: number;
    search?: string;
    method?: string;
    isActive?: boolean;
  }) {
    const page = params?.page || 1;
    const pageSize = params?.pageSize || 10;
    
    let query = this.supabase
      .from('endpoints')
      .select('*', { count: 'exact' });

    // Apply filters
    if (params?.search) {
      query = query.or(`name.ilike.%${params.search}%,path.ilike.%${params.search}%`);
    }
    
    if (params?.method) {
      query = query.eq('method', params.method);
    }
    
    if (params?.isActive !== undefined) {
      query = query.eq('is_active', params.isActive);
    }

    // Apply pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    
    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      console.error('Error fetching endpoints:', error);
      throw error;
    }

    return {
      data: data as Endpoint[],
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
      .from('endpoints')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching endpoint by id:', error);
      throw error;
    }

    return data as Endpoint;
  }

  async findByPathAndMethod(path: string, method: string) {
    const { data, error } = await this.supabase
      .from('endpoints')
      .select('*')
      .eq('path', path)
      .eq('method', method)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('Error fetching endpoint by path and method:', error);
      throw error;
    }

    return data as Endpoint | null;
  }

  async create(endpoint: EndpointInsert) {
    const { data, error } = await this.supabase
      .from('endpoints')
      .insert(endpoint)
      .select()
      .single();

    if (error) {
      console.error('Error creating endpoint:', error);
      throw error;
    }

    return data as Endpoint;
  }

  async update(id: string, updates: EndpointUpdate) {
    const { data, error } = await this.supabase
      .from('endpoints')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating endpoint:', error);
      throw error;
    }

    return data as Endpoint;
  }

  async delete(id: string) {
    const { error } = await this.supabase
      .from('endpoints')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting endpoint:', error);
      throw error;
    }

    return true;
  }

  async toggleActive(id: string) {
    const endpoint = await this.findById(id);
    
    const { data, error } = await this.supabase
      .from('endpoints')
      .update({ is_active: !endpoint.is_active })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error toggling endpoint active status:', error);
      throw error;
    }

    return data as Endpoint;
  }
}