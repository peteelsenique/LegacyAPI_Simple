'use client';

import { FC, useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EndpointSearchProps {
  className?: string;
}

const EndpointSearch: FC<EndpointSearchProps> = ({ className }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get('search') || '');
  const [debouncedValue, setDebouncedValue] = useState(searchValue);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(searchValue);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchValue]);

  // Update URL when debounced value changes
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (debouncedValue) {
      params.set('search', debouncedValue);
      params.set('page', '1'); // Reset to first page on search
    } else {
      params.delete('search');
    }
    
    router.push(`${pathname}?${params.toString()}`);
  }, [debouncedValue, pathname, router, searchParams]);

  return (
    <div className={cn('relative', className)}>
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="text"
        placeholder="Search by name or path..."
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value)}
        className="pl-9 w-full sm:w-64"
      />
    </div>
  );
};

export default EndpointSearch;