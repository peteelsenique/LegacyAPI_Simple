'use client';

import { FC } from 'react';
import { FileText, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';

import type { TestExample } from '@legacyapi/shared';

interface TestExampleSelectorProps {
  examples: TestExample[];
  selectedId: string | null;
  onSelect: (example: TestExample) => void;
  className?: string;
}

const TestExampleSelector: FC<TestExampleSelectorProps> = ({
  examples,
  selectedId,
  onSelect,
  className,
}) => {
  const formatDate = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getExamplePreview = (example: TestExample) => {
    const parts: string[] = [];
    
    if (example.testData.params && Object.keys(example.testData.params).length > 0) {
      parts.push(`${Object.keys(example.testData.params).length} params`);
    }
    if (example.testData.body && Object.keys(example.testData.body).length > 0) {
      parts.push(`body`);
    }
    if (example.testData.headers && Object.keys(example.testData.headers).length > 0) {
      parts.push(`${Object.keys(example.testData.headers).length} headers`);
    }
    
    return parts.length > 0 ? parts.join(', ') : 'empty';
  };

  if (examples.length === 0) {
    return null;
  }

  return (
    <Select
      value={selectedId || ''}
      onValueChange={(value) => {
        const example = examples.find((e) => e.id === value);
        if (example) {
          onSelect(example);
        }
      }}
    >
      <SelectTrigger className={cn('w-[250px]', className)}>
        <SelectValue placeholder="Load an example...">
          {selectedId ? (
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span className="truncate">
                {examples.find((e) => e.id === selectedId)?.name || 'Unknown'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
              <FileText className="h-4 w-4" />
              <span>Load an example...</span>
            </div>
          )}
        </SelectValue>
      </SelectTrigger>
      
      <SelectContent>
        <div className="p-2">
          <div className="text-xs font-semibold text-muted-foreground mb-2">
            Saved Examples ({examples.length}/5)
          </div>
        </div>
        
        {examples.map((example) => (
          <SelectItem key={example.id} value={example.id}>
            <div className="flex flex-col gap-1 py-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{example.name}</span>
                {example.expectedStatus && (
                  <Badge variant="outline" className="text-xs px-1">
                    {example.expectedStatus}
                  </Badge>
                )}
              </div>
              
              {example.description && (
                <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                  {example.description}
                </div>
              )}
              
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{getExamplePreview(example)}</span>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{formatDate(example.createdAt)}</span>
                </div>
              </div>
            </div>
          </SelectItem>
        ))}
        
        {examples.length >= 5 && (
          <div className="p-2 border-t">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="text-xs text-muted-foreground text-center">
                    Maximum examples reached
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Delete an existing example to add a new one</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        )}
      </SelectContent>
    </Select>
  );
};

export default TestExampleSelector;