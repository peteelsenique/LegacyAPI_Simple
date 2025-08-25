import { SupabaseClient } from '@supabase/supabase-js';
import { ListParams, PaginatedResult } from '@/types/api';
import { DatabaseError } from '@/app/api/_lib/errors';

export abstract class BaseRepository<T, DBT = any> {
  constructor(
    protected supabase: SupabaseClient,
    protected tableName: string
  ) {}

  async findAll(params: ListParams): Promise<PaginatedResult<T>> {
    const { 
      page = 1, 
      pageSize = 20, 
      filters = {}, 
      sortBy = 'created_at', 
      sortOrder = 'desc' 
    } = params;

    try {
      // Start building the query
      let query = this.supabase
        .from(this.tableName)
        .select('*', { count: 'exact' });

      // Apply filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          query = query.eq(key, value);
        }
      });

      // Apply sorting
      query = query.order(sortBy, { ascending: sortOrder === 'asc' });

      // Apply pagination
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        throw new DatabaseError(`Failed to fetch ${this.tableName}`, error);
      }

      const totalItems = count || 0;
      const totalPages = Math.ceil(totalItems / pageSize);

      return {
        data: (data || []).map(item => this.mapFromDatabase(item)),
        pagination: {
          page,
          pageSize,
          totalPages,
          totalItems
        }
      };
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError(`Unexpected error fetching ${this.tableName}`, error);
    }
  }

  async findById(id: string): Promise<T | null> {
    try {
      const { data, error } = await this.supabase
        .from(this.tableName)
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows returned
          return null;
        }
        throw new DatabaseError(`Failed to fetch ${this.tableName} by id`, error);
      }

      return data ? this.mapFromDatabase(data) : null;
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError(`Unexpected error fetching ${this.tableName} by id`, error);
    }
  }

  async create(data: Partial<T>): Promise<T> {
    try {
      const dbData = this.mapToDatabase(data);
      const { data: created, error } = await this.supabase
        .from(this.tableName)
        .insert(dbData)
        .select()
        .single();

      if (error) {
        throw new DatabaseError(`Failed to create ${this.tableName}`, error);
      }

      return this.mapFromDatabase(created);
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError(`Unexpected error creating ${this.tableName}`, error);
    }
  }

  async update(id: string, data: Partial<T>): Promise<T> {
    try {
      const dbData = this.mapToDatabase(data);
      const { data: updated, error } = await this.supabase
        .from(this.tableName)
        .update(dbData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw new DatabaseError(`Failed to update ${this.tableName}`, error);
      }

      return this.mapFromDatabase(updated);
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError(`Unexpected error updating ${this.tableName}`, error);
    }
  }

  async delete(id: string): Promise<void> {
    try {
      const { error } = await this.supabase
        .from(this.tableName)
        .delete()
        .eq('id', id);

      if (error) {
        throw new DatabaseError(`Failed to delete ${this.tableName}`, error);
      }
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError(`Unexpected error deleting ${this.tableName}`, error);
    }
  }

  // Abstract methods that must be implemented by subclasses
  protected abstract mapFromDatabase(dbItem: DBT): T;
  protected abstract mapToDatabase(item: Partial<T>): Partial<DBT>;
}