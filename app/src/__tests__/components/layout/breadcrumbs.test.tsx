import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { usePathname } from 'next/navigation';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
}));

describe('Breadcrumbs', () => {
  it('should render breadcrumbs for endpoints page', () => {
    (usePathname as any).mockReturnValue('/endpoints');
    
    render(<Breadcrumbs />);
    
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Endpoints')).toBeInTheDocument();
  });

  it('should render breadcrumbs for nested pages', () => {
    (usePathname as jest.Mock).mockReturnValue('/endpoints/new');
    
    render(<Breadcrumbs />);
    
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Endpoints')).toBeInTheDocument();
    expect(screen.getByText('New Endpoint')).toBeInTheDocument();
  });

  it('should not render breadcrumbs on home page', () => {
    (usePathname as jest.Mock).mockReturnValue('/');
    
    const { container } = render(<Breadcrumbs />);
    
    expect(container.firstChild).toBeNull();
  });

  it('should have clickable links except for current page', () => {
    (usePathname as jest.Mock).mockReturnValue('/endpoints/new');
    
    render(<Breadcrumbs />);
    
    const homeLink = screen.getByRole('link', { name: /home/i });
    const endpointsLink = screen.getByRole('link', { name: /endpoints/i });
    
    expect(homeLink).toHaveAttribute('href', '/');
    expect(endpointsLink).toHaveAttribute('href', '/endpoints');
  });
});