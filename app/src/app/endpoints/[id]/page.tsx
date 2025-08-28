import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import EndpointFormWithTemplates from '@/components/features/endpoints/EndpointFormWithTemplates';
import { endpointService } from '@/services/endpoint.service';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';

export const metadata: Metadata = {
  title: 'Edit Endpoint | LegacyAPI',
  description: 'Edit API endpoint configuration and script',
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditEndpointPage({ params }: PageProps) {
  const { id } = await params;
  
  let endpoint;
  try {
    endpoint = await endpointService.getById(id);
  } catch (error) {
    notFound();
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <Breadcrumbs />
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Edit Endpoint</h1>
        <p className="text-muted-foreground mt-2">
          Modify endpoint configuration and update the Playwright script
        </p>
      </div>
      
      <EndpointFormWithTemplates mode="edit" initialData={endpoint} />
    </div>
  );
}