'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Home } from 'lucide-react';

export function Breadcrumbs() {
  const pathname = usePathname();
  
  // Parse the pathname into segments
  const segments = pathname.split('/').filter(Boolean);
  
  // Generate breadcrumb items
  const breadcrumbs = React.useMemo(() => {
    const items = [
      {
        label: 'Home',
        href: '/',
        icon: <Home className="h-4 w-4" />,
      },
    ];
    
    let path = '';
    for (const segment of segments) {
      path += `/${segment}`;
      
      // Format the label (capitalize and handle special cases)
      let label = segment
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      
      // Special case handling
      if (segment === 'endpoints') {
        label = 'Endpoints';
      } else if (segment === 'new') {
        label = 'New Endpoint';
      } else if (segment === 'edit') {
        label = 'Edit Endpoint';
      } else if (segment === 'logs') {
        label = 'Logs';
      } else if (segment.match(/^[a-f0-9-]+$/)) {
        // UUID or ID - show as "Details"
        label = 'Details';
      }
      
      items.push({
        label,
        href: path,
        icon: null,
      });
    }
    
    return items;
  }, [pathname, segments]);
  
  if (breadcrumbs.length === 1) {
    // Don't show breadcrumbs on the home page
    return null;
  }
  
  return (
    <Breadcrumb className="mb-4">
      <BreadcrumbList>
        {breadcrumbs.map((item, index) => (
          <React.Fragment key={item.href}>
            <BreadcrumbItem>
              {index === breadcrumbs.length - 1 ? (
                <BreadcrumbPage className="flex items-center gap-1">
                  {item.icon}
                  {item.label}
                </BreadcrumbPage>
              ) : (
                <BreadcrumbLink asChild>
                  <Link href={item.href} className="flex items-center gap-1">
                    {item.icon}
                    {item.label}
                  </Link>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
            {index < breadcrumbs.length - 1 && <BreadcrumbSeparator />}
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}