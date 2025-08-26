import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { 
  ExecutionLog, 
  LogFilters, 
  PaginationMeta 
} from '@/../../packages/shared/src/types/logs.types';

interface LogsState {
  // Filters
  filters: LogFilters;
  setFilters: (filters: LogFilters) => void;
  updateFilter: <K extends keyof LogFilters>(key: K, value: LogFilters[K]) => void;
  clearFilters: () => void;

  // Pagination
  pagination: PaginationMeta | null;
  setPagination: (pagination: PaginationMeta) => void;

  // Logs data cache
  logs: ExecutionLog[];
  setLogs: (logs: ExecutionLog[]) => void;
  appendLogs: (logs: ExecutionLog[]) => void;

  // UI state
  isPolling: boolean;
  setIsPolling: (isPolling: boolean) => void;
  expandedLogIds: Set<string>;
  toggleLogExpansion: (logId: string) => void;
  collapseAllLogs: () => void;

  // Selection for bulk operations
  selectedLogIds: Set<string>;
  toggleLogSelection: (logId: string) => void;
  selectAllLogs: () => void;
  clearSelection: () => void;

  // Last fetch timestamp for cache invalidation
  lastFetchTime: Date | null;
  setLastFetchTime: (time: Date) => void;
}

const defaultFilters: LogFilters = {
  page: 1,
  limit: 50,
};

export const useLogsStore = create<LogsState>()(
  devtools(
    (set, get) => ({
      // Filters
      filters: defaultFilters,
      setFilters: (filters) => {
        set({ 
          filters,
          // Reset page when filters change
          pagination: get().pagination 
            ? { ...get().pagination!, page: filters.page || 1 }
            : null
        });
      },
      updateFilter: (key, value) => {
        set((state) => ({
          filters: {
            ...state.filters,
            [key]: value,
            // Reset to page 1 when filter changes (except for page itself)
            page: key === 'page' ? (value as number) : 1,
          },
        }));
      },
      clearFilters: () => {
        set({ 
          filters: defaultFilters,
          selectedLogIds: new Set(),
        });
      },

      // Pagination
      pagination: null,
      setPagination: (pagination) => set({ pagination }),

      // Logs data cache
      logs: [],
      setLogs: (logs) => set({ logs }),
      appendLogs: (newLogs) => {
        set((state) => {
          // Avoid duplicates
          const existingIds = new Set(state.logs.map(log => log.id));
          const uniqueNewLogs = newLogs.filter(log => !existingIds.has(log.id));
          return {
            logs: [...state.logs, ...uniqueNewLogs],
          };
        });
      },

      // UI state
      isPolling: true,
      setIsPolling: (isPolling) => set({ isPolling }),
      
      expandedLogIds: new Set(),
      toggleLogExpansion: (logId) => {
        set((state) => {
          const newExpanded = new Set(state.expandedLogIds);
          if (newExpanded.has(logId)) {
            newExpanded.delete(logId);
          } else {
            newExpanded.add(logId);
          }
          return { expandedLogIds: newExpanded };
        });
      },
      collapseAllLogs: () => set({ expandedLogIds: new Set() }),

      // Selection for bulk operations
      selectedLogIds: new Set(),
      toggleLogSelection: (logId) => {
        set((state) => {
          const newSelected = new Set(state.selectedLogIds);
          if (newSelected.has(logId)) {
            newSelected.delete(logId);
          } else {
            newSelected.add(logId);
          }
          return { selectedLogIds: newSelected };
        });
      },
      selectAllLogs: () => {
        set((state) => ({
          selectedLogIds: new Set(state.logs.map(log => log.id)),
        }));
      },
      clearSelection: () => set({ selectedLogIds: new Set() }),

      // Last fetch timestamp
      lastFetchTime: null,
      setLastFetchTime: (time) => set({ lastFetchTime: time }),
    }),
    {
      name: 'logs-store',
    }
  )
);