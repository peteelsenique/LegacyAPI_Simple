'use client';

import { FC, useState } from 'react';
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import type { TestResult } from '@legacyapi/shared';

interface TestResultDisplayProps {
  result: TestResult;
  className?: string;
}

const TestResultDisplay: FC<TestResultDisplayProps> = ({ result, className }) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    response: true,
    console: false,
    headers: false,
    error: result.status === 'failed',
  });

  const handleCopy = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  };

  const formatJSON = (data: any) => {
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return 'bg-green-500/10 text-green-700 dark:text-green-400';
      case 'failed':
        return 'bg-red-500/10 text-red-700 dark:text-red-400';
      case 'timeout':
        return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400';
      default:
        return 'bg-gray-500/10 text-gray-700 dark:text-gray-400';
    }
  };

  const getLogLevelIcon = (log: string) => {
    if (log.includes('[ERROR]') || log.includes('Error:')) {
      return '❌';
    }
    if (log.includes('[WARN]') || log.includes('Warning:')) {
      return '⚠️';
    }
    if (log.includes('[INFO]')) {
      return 'ℹ️';
    }
    return '📝';
  };

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  return (
    <Card className={cn('w-full', className)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Test Results</CardTitle>
          <div className="flex items-center gap-2">
            <Badge className={cn('px-2 py-1', getStatusColor(result.status))}>
              {result.status.charAt(0).toUpperCase() + result.status.slice(1)}
            </Badge>
            {result.durationMs !== undefined && (
              <Badge variant="outline" className="px-2 py-1">
                {formatDuration(result.durationMs)}
              </Badge>
            )}
            {result.httpStatus && (
              <Badge variant="secondary" className="px-2 py-1">
                HTTP {result.httpStatus}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Response Data Section */}
        {result.responseData !== undefined && (
          <Collapsible
            open={expandedSections.response}
            onOpenChange={() => toggleSection('response')}
          >
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">Response Data</h3>
                  <Badge variant="outline" className="text-xs">
                    {typeof result.responseData === 'object'
                      ? `${Object.keys(result.responseData).length} keys`
                      : typeof result.responseData}
                  </Badge>
                </div>
                {expandedSections.response ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="relative mt-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={() => handleCopy(formatJSON(result.responseData), 'response')}
                      >
                        {copiedField === 'response' ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Copy response data</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-[400px]">
                  <code className="text-sm font-mono">{formatJSON(result.responseData)}</code>
                </pre>
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Console Logs Section */}
        {result.consoleLogs && result.consoleLogs.length > 0 && (
          <Collapsible
            open={expandedSections.console}
            onOpenChange={() => toggleSection('console')}
          >
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">Console Output</h3>
                  <Badge variant="outline" className="text-xs">
                    {result.consoleLogs.length} logs
                  </Badge>
                </div>
                {expandedSections.console ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="mt-2 bg-muted p-4 rounded-lg max-h-[300px] overflow-auto">
                <div className="space-y-1">
                  {result.consoleLogs.map((log, index) => (
                    <div key={index} className="flex items-start gap-2 font-mono text-sm">
                      <span className="mt-0.5">{getLogLevelIcon(log)}</span>
                      <span className="flex-1 break-all">{log}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Headers Section */}
        {result.headers && Object.keys(result.headers).length > 0 && (
          <Collapsible
            open={expandedSections.headers}
            onOpenChange={() => toggleSection('headers')}
          >
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">Response Headers</h3>
                  <Badge variant="outline" className="text-xs">
                    {Object.keys(result.headers).length} headers
                  </Badge>
                </div>
                {expandedSections.headers ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="relative mt-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={() => handleCopy(formatJSON(result.headers), 'headers')}
                      >
                        {copiedField === 'headers' ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Copy headers</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <div className="bg-muted p-4 rounded-lg overflow-auto max-h-[300px]">
                  <table className="w-full">
                    <tbody>
                      {Object.entries(result.headers).map(([key, value]) => (
                        <tr key={key} className="border-b border-border/50 last:border-0">
                          <td className="font-mono text-sm font-medium py-1 pr-4">{key}:</td>
                          <td className="font-mono text-sm py-1 break-all">{String(value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Error Section */}
        {result.errorMessage && (
          <Collapsible
            open={expandedSections.error}
            onOpenChange={() => toggleSection('error')}
          >
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-destructive">Error Details</h3>
                  {result.errorCode && (
                    <Badge variant="destructive" className="text-xs">
                      {result.errorCode}
                    </Badge>
                  )}
                </div>
                {expandedSections.error ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="mt-2 bg-destructive/10 border border-destructive/20 p-4 rounded-lg">
                <pre className="text-sm text-destructive whitespace-pre-wrap font-mono">
                  {result.errorMessage}
                </pre>
                {process.env.NODE_ENV === 'development' && result.errorCode && (
                  <div className="mt-2 pt-2 border-t border-destructive/20">
                    <span className="text-xs font-semibold">Error Code: </span>
                    <span className="text-xs font-mono">{result.errorCode}</span>
                  </div>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
};

export default TestResultDisplay;