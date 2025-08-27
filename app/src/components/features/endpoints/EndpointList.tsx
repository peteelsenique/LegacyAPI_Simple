'use client';

import { FC, useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useEndpointStore } from '@/stores/endpoint.store';
import { PaginatedResponse, Endpoint } from '@legacyapi/shared/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Edit, Trash2, Plus } from 'lucide-react';
import EndpointSearch from './EndpointSearch';
import EndpointFilters from './EndpointFilters';
import EndpointPagination from './EndpointPagination';
import BulkActionBar from './BulkActionBar';
import DeleteEndpointDialog from './DeleteEndpointDialog';

interface EndpointListProps {
  className?: string;
  initialData: PaginatedResponse<Endpoint>;
  searchParams: Record<string, string | undefined>;
}

const EndpointList: FC<EndpointListProps> = ({ 
  className,
  initialData,
  searchParams
}) => {
  const router = useRouter();
  const urlSearchParams = useSearchParams();
  const [deleteEndpoint, setDeleteEndpoint] = useState<Endpoint | null>(null);
  
  const {
    endpoints: storeEndpoints,
    selectedIds,
    isLoading,
    error,
    pagination: storePagination,
    fetchEndpoints,
    toggleSelection,
    selectAll,
    clearSelection,
  } = useEndpointStore();

  // Use initial data directly if store is empty, otherwise use store data
  const endpoints = storeEndpoints.length > 0 ? storeEndpoints : (initialData?.data || []);
  const pagination = storePagination?.total > 0 ? storePagination : (initialData?.pagination || null);

  // Initialize store with server data
  useEffect(() => {
    if (initialData && initialData.data && initialData.data.length > 0) {
      useEndpointStore.setState({
        endpoints: initialData.data,
        pagination: initialData.pagination,
      });
    }
  }, []);

  // Method badge colors
  const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
      GET: 'bg-green-100 text-green-800',
      POST: 'bg-blue-100 text-blue-800',
      PUT: 'bg-yellow-100 text-yellow-800',
      DELETE: 'bg-red-100 text-red-800',
      PATCH: 'bg-purple-100 text-purple-800',
    };
    return colors[method] || 'bg-gray-100 text-gray-800';
  };

  // Status badge
  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
        Active
      </span>
    ) : (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
        Inactive
      </span>
    );
  };

  const handleEdit = (endpoint: Endpoint) => {
    router.push(`/endpoints/${endpoint.id}`);
  };

  const handleDelete = (endpoint: Endpoint) => {
    setDeleteEndpoint(endpoint);
  };

  const handleCreateNew = () => {
    router.push('/endpoints/new');
  };

  const isAllSelected = endpoints.length > 0 && selectedIds.size === endpoints.length;
  const isPartiallySelected = selectedIds.size > 0 && selectedIds.size < endpoints.length;

  if (isLoading && endpoints.length === 0) {
    return (
      <div className={cn('space-y-4', className)}>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn('text-center py-8', className)}>
        <p className="text-red-600">Error: {error}</p>
      </div>
    );
  }

  if (endpoints.length === 0) {
    return (
      <div className={cn('text-center py-12', className)}>
        <div className="mx-auto max-w-md">
          <h2 className="text-2xl font-semibold mb-2">No endpoints yet</h2>
          <p className="text-muted-foreground mb-6">
            Get started by creating your first API endpoint.
          </p>
          <Button onClick={handleCreateNew}>
            <Plus className="mr-2 h-4 w-4" />
            Create Endpoint
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex flex-col sm:flex-row gap-4">
          <EndpointSearch />
          <EndpointFilters />
        </div>
        <Button onClick={handleCreateNew}>
          <Plus className="mr-2 h-4 w-4" />
          Create Endpoint
        </Button>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && <BulkActionBar />}

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={(checked) => selectAll(!!checked)}
                  aria-label="Select all"
                />
              </TableHead>
              <TableHead>Path</TableHead>
              <TableHead className="w-24">Method</TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="w-24">Status</TableHead>
              <TableHead className="w-32">Executions</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {endpoints.map((endpoint) => (
              <TableRow key={endpoint.id}>
                <TableCell>
                  <Checkbox
                    checked={selectedIds.has(endpoint.id)}
                    onCheckedChange={() => toggleSelection(endpoint.id)}
                    aria-label={`Select ${endpoint.name}`}
                  />
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {endpoint.path}
                </TableCell>
                <TableCell>
                  <span className={cn(
                    'inline-flex items-center px-2 py-1 rounded-md text-xs font-medium',
                    getMethodColor(endpoint.method)
                  )}>
                    {endpoint.method}
                  </span>
                </TableCell>
                <TableCell>{endpoint.name}</TableCell>
                <TableCell>{getStatusBadge(endpoint.isActive)}</TableCell>
                <TableCell className="text-muted-foreground">
                  {endpoint.executionCount}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Open menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEdit(endpoint)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleDelete(endpoint)}
                        className="text-red-600"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <EndpointPagination />

      {/* Delete Dialog */}
      <DeleteEndpointDialog
        endpoint={deleteEndpoint}
        onClose={() => setDeleteEndpoint(null)}
      />
    </div>
  );
};

export default EndpointList;