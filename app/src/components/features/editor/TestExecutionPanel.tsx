'use client';

import { FC, useState } from 'react';
import { Play, Loader2, ChevronDown, ChevronUp, Save } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import MonacoEditor from './MonacoEditor';
import { endpointService } from '@/services/endpoint.service';

interface TestExecutionPanelProps {
  scriptCode: string;
  endpointPath: string;
  method: string;
  className?: string;
}

interface TestResult {
  success: boolean;
  data?: any;
  error?: string;
  duration?: number;
  logs?: string[];
  timestamp?: string;
}

const TestExecutionPanel: FC<TestExecutionPanelProps> = ({
  scriptCode,
  endpointPath,
  method,
  className,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isExecuting, setIsExecuting] = useState(false);
  const [testData, setTestData] = useState('{\n  "params": {},\n  "body": {}\n}');
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);

  const handleExecuteTest = async () => {
    if (!scriptCode || scriptCode.trim() === '') {
      toast.error('Please write a script before testing');
      return;
    }

    setIsExecuting(true);
    setConsoleLogs([]);
    setTestResult(null);

    try {
      // Parse test data
      let parsedTestData;
      try {
        parsedTestData = JSON.parse(testData);
      } catch (e) {
        toast.error('Invalid JSON in test data');
        setIsExecuting(false);
        return;
      }

      const startTime = Date.now();
      
      // Call the actual endpoint directly instead of the test endpoint
      // Convert the endpoint path to the execute path
      const executePath = endpointPath.replace('/api/', '/api/execute/');
      
      // Execute test by calling the actual endpoint
      const response = await fetch(executePath, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          ...parsedTestData.headers,
        },
        body: method !== 'GET' ? JSON.stringify({
          ...parsedTestData.params,
          ...parsedTestData.body,
        }) : undefined,
      });
      
      const result = await response.json();
      
      const duration = Date.now() - startTime;

      setTestResult({
        success: result.success || false,
        data: result.data || result,
        error: result.error,
        duration,
        logs: result.logs || [],
        timestamp: new Date().toISOString(),
      });

      if (result.logs && Array.isArray(result.logs)) {
        setConsoleLogs(result.logs);
      }

      if (result.success) {
        toast.success('Test executed successfully');
      } else {
        toast.error('Test failed - check results');
      }
    } catch (error) {
      const duration = Date.now() - Date.now();
      setTestResult({
        success: false,
        error: error instanceof Error ? error.message : 'Test execution failed',
        duration,
        timestamp: new Date().toISOString(),
      });
      toast.error('Test execution failed');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleSaveAsExample = () => {
    if (!testResult) {
      toast.error('No test result to save');
      return;
    }

    // In a real implementation, this would save to a database or file
    const example = {
      testData: JSON.parse(testData),
      expectedResult: testResult.data,
      timestamp: testResult.timestamp,
    };

    localStorage.setItem(
      `endpoint-example-${endpointPath}`,
      JSON.stringify(example)
    );

    toast.success('Example saved successfully');
  };

  return (
    <Card className={cn('mt-6', className)}>
      <CardHeader className="cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Play className="h-5 w-5" />
            Test Execution Panel
          </CardTitle>
          {isExpanded ? (
            <ChevronUp className="h-5 w-5" />
          ) : (
            <ChevronDown className="h-5 w-5" />
          )}
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent>
          <Accordion type="single" collapsible defaultValue="test-data">
            <AccordionItem value="test-data">
              <AccordionTrigger>Test Data (JSON)</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4">
                  <div className="text-sm text-muted-foreground mb-2">
                    Configure the request data that will be passed to your script
                  </div>
                  <MonacoEditor
                    value={testData}
                    onChange={setTestData}
                    height="200px"
                  />
                  <Button
                    onClick={handleExecuteTest}
                    disabled={isExecuting || !scriptCode}
                    className="w-full"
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
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {testResult && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold">Test Results</h3>
                  <Badge variant={testResult.success ? 'default' : 'destructive'}>
                    {testResult.success ? 'Success' : 'Failed'}
                  </Badge>
                  {testResult.duration && (
                    <span className="text-sm text-muted-foreground">
                      {testResult.duration}ms
                    </span>
                  )}
                </div>
                {testResult.success && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSaveAsExample}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    Save as Example
                  </Button>
                )}
              </div>

              <Tabs defaultValue="response" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="response">Response</TabsTrigger>
                  <TabsTrigger value="console">Console Logs</TabsTrigger>
                  <TabsTrigger value="error">Errors</TabsTrigger>
                </TabsList>

                <TabsContent value="response" className="mt-4">
                  {testResult.success ? (
                    <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96">
                      <code className="text-sm">
                        {JSON.stringify(testResult.data, null, 2)}
                      </code>
                    </pre>
                  ) : (
                    <div className="text-muted-foreground">
                      No response data (test failed)
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="console" className="mt-4">
                  {consoleLogs.length > 0 ? (
                    <div className="bg-muted p-4 rounded-lg space-y-1 max-h-96 overflow-auto">
                      {consoleLogs.map((log, index) => (
                        <div key={index} className="font-mono text-sm">
                          {log}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-muted-foreground">No console output</div>
                  )}
                </TabsContent>

                <TabsContent value="error" className="mt-4">
                  {testResult.error ? (
                    <div className="bg-destructive/10 text-destructive p-4 rounded-lg">
                      <pre className="text-sm whitespace-pre-wrap">
                        {testResult.error}
                      </pre>
                    </div>
                  ) : (
                    <div className="text-muted-foreground">No errors</div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
};

export default TestExecutionPanel;