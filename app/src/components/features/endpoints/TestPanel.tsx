'use client';

import { FC, useState, useCallback, useEffect } from 'react';
import { Play, Loader2, Save, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import { Separator } from '@/components/ui/separator';

import TestExampleSelector from './TestExampleSelector';
import type { TestResult, TestExample, TestEndpointRequest } from '@legacyapi/shared';

interface TestPanelProps {
  scriptCode: string;
  timeoutSeconds: number;
  endpointId?: string;
  endpointPath?: string;
  method?: string;
  testExamples?: TestExample[];
  onSaveExample?: (example: TestExample) => Promise<void>;
  onTestExecute?: (request: TestEndpointRequest) => Promise<TestResult>;
  className?: string;
}

const TestPanel: FC<TestPanelProps> = ({
  scriptCode,
  timeoutSeconds,
  endpointId,
  endpointPath,
  method = 'POST',
  testExamples = [],
  onSaveExample,
  onTestExecute,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [testData, setTestData] = useState({
    params: '',
    body: '',
    headers: '',
  });
  const [result, setResult] = useState<TestResult | null>(null);
  const [selectedExample, setSelectedExample] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Parse JSON safely
  const parseJSON = (value: string, fallback: any = {}) => {
    if (!value || value.trim() === '') return fallback;
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  };

  // Validate JSON in test data fields
  const validateTestData = () => {
    const errors: string[] = [];
    
    if (testData.params && parseJSON(testData.params) === null) {
      errors.push('Invalid JSON in Parameters field');
    }
    if (testData.body && parseJSON(testData.body) === null) {
      errors.push('Invalid JSON in Body field');
    }
    if (testData.headers && parseJSON(testData.headers) === null) {
      errors.push('Invalid JSON in Headers field');
    }
    
    if (errors.length > 0) {
      toast.error(errors.join(', '));
      return false;
    }
    return true;
  };

  // Handle test execution
  const handleExecuteTest = async () => {
    if (!scriptCode || scriptCode.trim() === '') {
      toast.error('Please write a script before testing');
      return;
    }

    if (!validateTestData()) {
      return;
    }

    setIsExecuting(true);
    setResult(null);

    try {
      // If we have an endpoint path, call the actual endpoint directly
      if (endpointPath) {
        // Convert the endpoint path to the execute path
        const executePath = endpointPath.replace('/api/', '/api/execute/');
        
        // Prepare request data
        const parsedParams = parseJSON(testData.params, {});
        const parsedBody = parseJSON(testData.body, {});
        const parsedHeaders = parseJSON(testData.headers, {});
        
        // Execute test by calling the actual endpoint
        // Add ?format=json to force JSON response for testing
        const urlWithParams = new URL(executePath, window.location.origin);
        urlWithParams.searchParams.set('format', 'json');
        Object.entries(parsedParams).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            urlWithParams.searchParams.set(key, String(value));
          }
        });
        
        const response = await fetch(urlWithParams.toString(), {
          method: method,
          headers: {
            'Content-Type': 'application/json',
            ...parsedHeaders,
          },
          body: method !== 'GET' ? JSON.stringify(parsedBody) : undefined,
        });
        
        const data = await response.json();
        const testResult: TestResult = {
          status: data.success ? 'success' : 'failed',
          responseData: data.success ? data.data : undefined,
          errorMessage: !data.success ? (data.error?.message || 'Request failed') : undefined,
          durationMs: data.executionTime || 0,
          consoleLogs: data.logs || [],
          httpStatus: response.status,
          headers: Object.fromEntries(response.headers.entries()),
        };
        
        setResult(testResult);
        
        if (testResult.status === 'success') {
          toast.success(`Test executed successfully in ${testResult.durationMs}ms`);
        } else {
          toast.error('Test failed - check the error tab for details');
        }
      } else if (onTestExecute) {
        // Fall back to using the test endpoint if no path is provided
        const request: TestEndpointRequest = {
          scriptCode,
          timeoutSeconds,
          testData: {
            params: parseJSON(testData.params, {}),
            body: parseJSON(testData.body, {}),
            headers: parseJSON(testData.headers, {}),
          },
        };
        
        const testResult = await onTestExecute(request);
        setResult(testResult);
        
        if (testResult.status === 'success') {
          toast.success(`Test executed successfully in ${testResult.durationMs}ms`);
        } else if (testResult.status === 'timeout') {
          toast.error(`Test timed out after ${timeoutSeconds}s`);
        } else {
          toast.error('Test failed - check the error tab for details');
        }
      } else {
        toast.error('Test execution not configured');
      }
    } catch (error) {
      setResult({
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Test execution failed',
        durationMs: 0,
        consoleLogs: [],
      });
      toast.error('Test execution failed');
    } finally {
      setIsExecuting(false);
    }
  };

  // Handle keyboard shortcut (Ctrl/Cmd + Enter)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && isOpen) {
        e.preventDefault();
        handleExecuteTest();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, scriptCode, testData]);

  // Load selected example
  const handleLoadExample = (example: TestExample) => {
    setSelectedExample(example.id);
    setTestData({
      params: JSON.stringify(example.testData.params || {}, null, 2),
      body: JSON.stringify(example.testData.body || {}, null, 2),
      headers: JSON.stringify(example.testData.headers || {}, null, 2),
    });
    toast.success(`Loaded example: ${example.name}`);
  };

  // Save test as example
  const handleSaveAsExample = async () => {
    if (!result || result.status !== 'success') {
      toast.error('Can only save successful test results as examples');
      return;
    }

    if (testExamples.length >= 5) {
      toast.error('Maximum of 5 examples allowed per endpoint');
      return;
    }

    const name = prompt('Enter a name for this example:');
    if (!name) return;

    const example: TestExample = {
      id: `example-${Date.now()}`,
      name,
      description: prompt('Enter an optional description:') || undefined,
      testData: {
        params: parseJSON(testData.params, {}),
        body: parseJSON(testData.body, {}),
        headers: parseJSON(testData.headers, {}),
      },
      expectedStatus: result.httpStatus,
      createdAt: new Date().toISOString(),
    };

    if (onSaveExample) {
      try {
        await onSaveExample(example);
        toast.success('Example saved successfully');
      } catch (error) {
        toast.error('Failed to save example');
      }
    }
  };

  // Copy to clipboard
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

  // Format JSON for display
  const formatJSON = (data: any) => {
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  };

  // Get log level color
  const getLogLevelColor = (log: string) => {
    if (log.includes('[ERROR]') || log.includes('Error:')) return 'text-destructive';
    if (log.includes('[WARN]') || log.includes('Warning:')) return 'text-yellow-600';
    return 'text-muted-foreground';
  };

  const isDev = process.env.NODE_ENV === 'development';

  return (
    <Card className={cn('mt-4', className)}>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Play className="h-5 w-5" />
                <CardTitle>Test Execution Panel</CardTitle>
                {result && (
                  <Badge variant={result.status === 'success' ? 'default' : 'destructive'}>
                    {result.status}
                  </Badge>
                )}
              </div>
              {isOpen ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </div>
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="space-y-4">
            {/* Test Data Input */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Test Data Input</Label>
                {testExamples.length > 0 && (
                  <TestExampleSelector
                    examples={testExamples}
                    selectedId={selectedExample}
                    onSelect={handleLoadExample}
                  />
                )}
              </div>

              <Tabs defaultValue="params" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="params">Parameters</TabsTrigger>
                  <TabsTrigger value="body">Body</TabsTrigger>
                  <TabsTrigger value="headers">Headers</TabsTrigger>
                </TabsList>

                <TabsContent value="params" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="params">Query/Path Parameters (JSON)</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopy(testData.params, 'params')}
                          >
                            {copiedField === 'params' ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Copy to clipboard</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Textarea
                    id="params"
                    value={testData.params}
                    onChange={(e) => setTestData({ ...testData, params: e.target.value })}
                    placeholder='{\n  "id": "123",\n  "filter": "active"\n}'
                    className="font-mono text-sm min-h-[120px]"
                  />
                </TabsContent>

                <TabsContent value="body" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="body">Request Body (JSON)</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopy(testData.body, 'body')}
                          >
                            {copiedField === 'body' ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Copy to clipboard</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Textarea
                    id="body"
                    value={testData.body}
                    onChange={(e) => setTestData({ ...testData, body: e.target.value })}
                    placeholder='{\n  "name": "Test Item",\n  "value": 100\n}'
                    className="font-mono text-sm min-h-[120px]"
                  />
                </TabsContent>

                <TabsContent value="headers" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="headers">Request Headers (JSON)</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopy(testData.headers, 'headers')}
                          >
                            {copiedField === 'headers' ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Copy to clipboard</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Textarea
                    id="headers"
                    value={testData.headers}
                    onChange={(e) => setTestData({ ...testData, headers: e.target.value })}
                    placeholder='{\n  "Authorization": "Bearer token",\n  "X-Custom-Header": "value"\n}'
                    className="font-mono text-sm min-h-[120px]"
                  />
                </TabsContent>
              </Tabs>

              {/* Test Execution Button */}
              <div className="flex items-center gap-2">
                <Button
                  onClick={handleExecuteTest}
                  disabled={isExecuting || !scriptCode}
                  className="flex-1"
                >
                  {isExecuting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Executing...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run Test
                    </>
                  )}
                </Button>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-xs text-muted-foreground">
                        Press Ctrl+Enter to run
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>Keyboard shortcut</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              {/* Execution Progress Indicator */}
              {isExecuting && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Executing test... (timeout: {timeoutSeconds}s)</span>
                </div>
              )}
            </div>

            <Separator />

            {/* Test Results */}
            {result && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold">Test Results</h3>
                    <Badge variant={result.status === 'success' ? 'default' : 'destructive'}>
                      {result.status}
                    </Badge>
                    {result.durationMs !== undefined && (
                      <span className="text-sm text-muted-foreground">
                        {result.durationMs}ms
                      </span>
                    )}
                    {result.httpStatus && (
                      <Badge variant="outline">
                        HTTP {result.httpStatus}
                      </Badge>
                    )}
                  </div>
                  {result.status === 'success' && onSaveExample && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSaveAsExample}
                      disabled={testExamples.length >= 5}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save as Example
                    </Button>
                  )}
                </div>

                <Tabs defaultValue="response" className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="response">Response</TabsTrigger>
                    <TabsTrigger value="console">Console</TabsTrigger>
                    <TabsTrigger value="headers">Headers</TabsTrigger>
                    <TabsTrigger value="error">
                      Errors {result.errorMessage && '(1)'}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="response" className="mt-4">
                    {result.responseData !== undefined ? (
                      <div className="relative">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={() => handleCopy(formatJSON(result.responseData), 'response')}
                        >
                          {copiedField === 'response' ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96">
                          <code className="text-sm">{formatJSON(result.responseData)}</code>
                        </pre>
                      </div>
                    ) : (
                      <div className="text-muted-foreground p-4">No response data</div>
                    )}
                  </TabsContent>

                  <TabsContent value="console" className="mt-4">
                    {result.consoleLogs && result.consoleLogs.length > 0 ? (
                      <div className="bg-muted p-4 rounded-lg space-y-1 max-h-96 overflow-auto">
                        {result.consoleLogs.map((log, index) => (
                          <div
                            key={index}
                            className={cn('font-mono text-sm', getLogLevelColor(log))}
                          >
                            {log}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-muted-foreground p-4">No console output</div>
                    )}
                  </TabsContent>

                  <TabsContent value="headers" className="mt-4">
                    {result.headers ? (
                      <div className="relative">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={() => handleCopy(formatJSON(result.headers), 'headers-result')}
                        >
                          {copiedField === 'headers-result' ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96">
                          <code className="text-sm">{formatJSON(result.headers)}</code>
                        </pre>
                      </div>
                    ) : (
                      <div className="text-muted-foreground p-4">No response headers</div>
                    )}
                  </TabsContent>

                  <TabsContent value="error" className="mt-4">
                    {result.errorMessage ? (
                      <div className="bg-destructive/10 text-destructive p-4 rounded-lg">
                        <pre className="text-sm whitespace-pre-wrap">
                          {result.errorMessage}
                          {isDev && result.errorCode && (
                            <>
                              {'\n\n'}
                              <span className="font-semibold">Error Code:</span> {result.errorCode}
                            </>
                          )}
                        </pre>
                      </div>
                    ) : (
                      <div className="text-muted-foreground p-4">No errors</div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};

export default TestPanel;