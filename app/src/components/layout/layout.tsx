'use client';

import * as React from 'react';
import { Navigation } from './navigation';
import { Breadcrumbs } from './breadcrumbs';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-6">
          <Breadcrumbs />
          {children}
        </div>
      </main>
    </div>
  );
}