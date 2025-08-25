import { create } from 'zustand';
import { 
  Endpoint, 
  ListParams, 
  PaginatedResponse 
} from '@legacyapi/shared/types';
import { endpointService } from '@/services/endpoint.service';

interface EndpointStore {
  // State
  endpoints: Endpoint[];
  selectedEndpoint: Endpoint | null;
  selectedIds: Set<string>;
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  
  // Actions
  fetchEndpoints: (params?: ListParams) => Promise<void>;
  deleteEndpoint: (id: string) => Promise<void>;
  bulkUpdateStatus: (ids: string[], isActive: boolean) => Promise<void>;
  selectEndpoint: (endpoint: Endpoint | null) => void;
  toggleSelection: (id: string) => void;
  selectAll: (select: boolean) => void;
  clearSelection: () => void;
  setError: (error: string | null) => void;
}

export const useEndpointStore = create<EndpointStore>((set, get) => ({
  // Initial state
  endpoints: [],
  selectedEndpoint: null,
  selectedIds: new Set(),
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  },
  
  // Actions
  fetchEndpoints: async (params?: ListParams) => {
    set({ isLoading: true, error: null });
    try {
      const response = await endpointService.list(params);
      set({
        endpoints: response.data,
        pagination: response.pagination,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch endpoints',
        isLoading: false,
      });
    }
  },
  
  deleteEndpoint: async (id: string) => {
    const { endpoints } = get();
    const endpoint = endpoints.find(e => e.id === id);
    
    if (!endpoint) return;
    
    // Optimistic update
    set(state => ({
      endpoints: state.endpoints.filter(e => e.id !== id),
      selectedIds: new Set(Array.from(state.selectedIds).filter(sid => sid !== id)),
    }));
    
    try {
      await endpointService.delete(id);
      // Refetch to ensure consistency
      await get().fetchEndpoints();
    } catch (error) {
      // Rollback on error
      set(state => ({
        endpoints: [...state.endpoints, endpoint],
        error: error instanceof Error ? error.message : 'Failed to delete endpoint',
      }));
    }
  },
  
  bulkUpdateStatus: async (ids: string[], isActive: boolean) => {
    const { endpoints } = get();
    const originalEndpoints = [...endpoints];
    
    // Optimistic update
    set(state => ({
      endpoints: state.endpoints.map(e => 
        ids.includes(e.id) ? { ...e, isActive } : e
      ),
    }));
    
    try {
      await endpointService.bulkUpdate(ids, { isActive });
      // Clear selection after successful update
      set({ selectedIds: new Set() });
      // Refetch to ensure consistency
      await get().fetchEndpoints();
    } catch (error) {
      // Rollback on error
      set({
        endpoints: originalEndpoints,
        error: error instanceof Error ? error.message : 'Failed to update endpoints',
      });
    }
  },
  
  selectEndpoint: (endpoint: Endpoint | null) => {
    set({ selectedEndpoint: endpoint });
  },
  
  toggleSelection: (id: string) => {
    set(state => {
      const newSelection = new Set(state.selectedIds);
      if (newSelection.has(id)) {
        newSelection.delete(id);
      } else {
        newSelection.add(id);
      }
      return { selectedIds: newSelection };
    });
  },
  
  selectAll: (select: boolean) => {
    set(state => ({
      selectedIds: select ? new Set(state.endpoints.map(e => e.id)) : new Set(),
    }));
  },
  
  clearSelection: () => {
    set({ selectedIds: new Set() });
  },
  
  setError: (error: string | null) => {
    set({ error });
  },
}));