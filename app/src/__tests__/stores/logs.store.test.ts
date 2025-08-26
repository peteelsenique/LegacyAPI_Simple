import { describe, it, expect, beforeEach } from 'vitest';
import { useLogsStore } from '@/stores/logs.store';
import type { ExecutionLog } from '@/../../packages/shared/src/types/logs.types';

describe('LogsStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useLogsStore.setState({
      filters: { page: 1, limit: 50 },
      pagination: null,
      logs: [],
      isPolling: true,
      expandedLogIds: new Set(),
      selectedLogIds: new Set(),
      lastFetchTime: null,
    });
  });

  describe('filters management', () => {
    it('should set filters', () => {
      const store = useLogsStore.getState();
      
      store.setFilters({
        page: 2,
        limit: 25,
        endpointId: 'test-id',
        status: ['success'],
      });

      expect(useLogsStore.getState().filters).toEqual({
        page: 2,
        limit: 25,
        endpointId: 'test-id',
        status: ['success'],
      });
    });

    it('should update individual filter and reset page', () => {
      const store = useLogsStore.getState();
      
      store.setFilters({ page: 5, limit: 50 });
      store.updateFilter('search', 'error');

      const filters = useLogsStore.getState().filters;
      expect(filters.search).toBe('error');
      expect(filters.page).toBe(1); // Should reset to page 1
    });

    it('should not reset page when updating page itself', () => {
      const store = useLogsStore.getState();
      
      store.updateFilter('page', 3);
      expect(useLogsStore.getState().filters.page).toBe(3);
    });

    it('should clear filters', () => {
      const store = useLogsStore.getState();
      
      store.setFilters({
        page: 2,
        limit: 100,
        search: 'test',
        status: ['failed'],
      });
      
      store.clearFilters();

      expect(useLogsStore.getState().filters).toEqual({
        page: 1,
        limit: 50,
      });
    });
  });

  describe('logs data management', () => {
    const mockLog: ExecutionLog = {
      id: '1',
      endpointId: 'ep1',
      endpointPath: '/api/test',
      method: 'GET',
      status: 'success',
      requestData: {},
      responseData: {},
      errorMessage: null,
      errorCode: null,
      durationMs: 100,
      consoleLogs: [],
      createdAt: new Date(),
    };

    it('should set logs', () => {
      const store = useLogsStore.getState();
      store.setLogs([mockLog]);
      
      expect(useLogsStore.getState().logs).toHaveLength(1);
      expect(useLogsStore.getState().logs[0].id).toBe('1');
    });

    it('should append logs without duplicates', () => {
      const store = useLogsStore.getState();
      const log2 = { ...mockLog, id: '2' };
      
      store.setLogs([mockLog]);
      store.appendLogs([mockLog, log2]); // Try to add duplicate and new
      
      const logs = useLogsStore.getState().logs;
      expect(logs).toHaveLength(2);
      expect(logs.map(l => l.id)).toEqual(['1', '2']);
    });
  });

  describe('UI state management', () => {
    it('should toggle polling state', () => {
      const store = useLogsStore.getState();
      
      expect(useLogsStore.getState().isPolling).toBe(true);
      store.setIsPolling(false);
      expect(useLogsStore.getState().isPolling).toBe(false);
    });

    it('should toggle log expansion', () => {
      const store = useLogsStore.getState();
      
      store.toggleLogExpansion('log1');
      expect(useLogsStore.getState().expandedLogIds.has('log1')).toBe(true);
      
      store.toggleLogExpansion('log1');
      expect(useLogsStore.getState().expandedLogIds.has('log1')).toBe(false);
    });

    it('should collapse all logs', () => {
      const store = useLogsStore.getState();
      
      store.toggleLogExpansion('log1');
      store.toggleLogExpansion('log2');
      store.collapseAllLogs();
      
      expect(useLogsStore.getState().expandedLogIds.size).toBe(0);
    });
  });

  describe('selection management', () => {
    it('should toggle log selection', () => {
      const store = useLogsStore.getState();
      
      store.toggleLogSelection('log1');
      expect(useLogsStore.getState().selectedLogIds.has('log1')).toBe(true);
      
      store.toggleLogSelection('log1');
      expect(useLogsStore.getState().selectedLogIds.has('log1')).toBe(false);
    });

    it('should select all logs', () => {
      const store = useLogsStore.getState();
      const logs: ExecutionLog[] = [
        { id: '1', endpointId: 'ep1', endpointPath: '/test', method: 'GET', status: 'success', requestData: {}, durationMs: 100, consoleLogs: [], createdAt: new Date() } as ExecutionLog,
        { id: '2', endpointId: 'ep2', endpointPath: '/test2', method: 'POST', status: 'failed', requestData: {}, durationMs: 200, consoleLogs: [], createdAt: new Date() } as ExecutionLog,
      ];
      
      store.setLogs(logs);
      store.selectAllLogs();
      
      const selected = useLogsStore.getState().selectedLogIds;
      expect(selected.has('1')).toBe(true);
      expect(selected.has('2')).toBe(true);
    });

    it('should clear selection', () => {
      const store = useLogsStore.getState();
      
      store.toggleLogSelection('log1');
      store.toggleLogSelection('log2');
      store.clearSelection();
      
      expect(useLogsStore.getState().selectedLogIds.size).toBe(0);
    });
  });

  describe('pagination management', () => {
    it('should set pagination', () => {
      const store = useLogsStore.getState();
      
      store.setPagination({
        page: 2,
        limit: 50,
        total: 200,
        totalPages: 4,
      });
      
      const pagination = useLogsStore.getState().pagination;
      expect(pagination?.page).toBe(2);
      expect(pagination?.total).toBe(200);
    });
  });
});