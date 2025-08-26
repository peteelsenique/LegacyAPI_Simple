import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import EndpointForm from '@/components/features/endpoints/EndpointForm';
import { endpointService } from '@/services/endpoint.service';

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
      <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
        <Link href="/" className="hover:text-foreground transition-colors">
          Dashboard
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/endpoints" className="hover:text-foreground transition-colors">
          Endpoints
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Edit</span>
      </nav>
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Edit Endpoint</h1>
        <p className="text-muted-foreground mt-2">
          Modify endpoint configuration and update the Playwright script
        </p>
      </div>
      
      <EndpointForm mode="edit" initialData={endpoint} />
    </div>
  );
}