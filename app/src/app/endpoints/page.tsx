import { Metadata } from 'next';
import { Suspense } from 'react';
import EndpointList from '@/components/features/endpoints/EndpointList';
import { endpointService } from '@/services/endpoint.service';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';

export const metadata: Metadata = {
  title: 'Endpoints | Simple API Manager',
  description: 'Manage your API endpoints'
};

interface PageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
    method?: string;
    status?: string;
    pageSize?: string;
  }>;
}

export default async function EndpointsPage({ searchParams }: PageProps) {
  // Await searchParams as required in Next.js 15
  const awaitedSearchParams = await searchParams;
  
  // Parse search params for API call
  const params = {
    page: parseInt(awaitedSearchParams.page || '1'),
    pageSize: parseInt(awaitedSearchParams.pageSize || '20'),
    search: awaitedSearchParams.search,
    method: awaitedSearchParams.method as 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | undefined,
    isActive: awaitedSearchParams.status === 'active' ? true : 
              awaitedSearchParams.status === 'inactive' ? false : undefined,
  };

  // Fetch data server-side
  const data = await endpointService.list(params);

  return (
    <div className="container mx-auto py-8">
      <Breadcrumbs />
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">API Endpoints</h1>
          <p className="text-muted-foreground">
            Manage and monitor your API endpoints
          </p>
        </div>
        
        <Suspense fallback={<div>Loading...</div>}>
          <EndpointList 
            initialData={data} 
            searchParams={awaitedSearchParams}
          />
        </Suspense>
      </div>
    </div>
  );
}