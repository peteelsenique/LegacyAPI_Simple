import { Metadata } from 'next';
import EndpointFormWithTemplates from '@/components/features/endpoints/EndpointFormWithTemplates';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';

export const metadata: Metadata = {
  title: 'Create Endpoint | LegacyAPI',
  description: 'Create a new API endpoint with Playwright script',
};

export default function CreateEndpointPage() {
  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <Breadcrumbs />
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Create New Endpoint</h1>
        <p className="text-muted-foreground mt-2">
          Define a new API endpoint with a Playwright automation script or use a pre-built template
        </p>
      </div>
      
      <EndpointFormWithTemplates mode="create" />
    </div>
  );
}