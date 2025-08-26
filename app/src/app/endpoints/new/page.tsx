import { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import EndpointForm from '@/components/features/endpoints/EndpointForm';

export const metadata: Metadata = {
  title: 'Create Endpoint | LegacyAPI',
  description: 'Create a new API endpoint with Playwright script',
};

export default function CreateEndpointPage() {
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
        <span className="text-foreground">Create</span>
      </nav>
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Create New Endpoint</h1>
        <p className="text-muted-foreground mt-2">
          Define a new API endpoint with a Playwright automation script
        </p>
      </div>
      
      <EndpointForm mode="create" />
    </div>
  );
}