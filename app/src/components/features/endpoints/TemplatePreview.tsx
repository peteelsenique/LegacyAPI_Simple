'use client';

import { FC, useState } from 'react';
import { Copy, Check, FileCode, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Template } from '@/templates/playwright';

interface TemplatePreviewProps {
  template: Template;
  appliedScript?: string;
  onApply?: () => void;
  onCustomize?: () => void;
}

export const TemplatePreview: FC<TemplatePreviewProps> = ({
  template,
  appliedScript,
  onApply,
  onCustomize,
}) => {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const handleCopy = async (text: string, section: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSection(section);
      setTimeout(() => setCopiedSection(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const formatScript = (script: string) => {
    // Basic formatting for display
    return script
      .trim()
      .replace(/\n\s*\n\s*\n/g, '\n\n') // Remove excessive blank lines
      .replace(/^\s{2}/gm, ''); // Remove leading spaces
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>{template.name}</CardTitle>
            <CardDescription>{template.description}</CardDescription>
          </div>
          <div className="flex gap-2">
            {onCustomize && (
              <Button variant="outline" size="sm" onClick={onCustomize}>
                Customize
              </Button>
            )}
            {onApply && (
              <Button size="sm" onClick={onApply}>
                Apply Template
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <Tabs defaultValue="script" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="script">Script</TabsTrigger>
            <TabsTrigger value="parameters">Parameters</TabsTrigger>
            <TabsTrigger value="examples">Examples</TabsTrigger>
            <TabsTrigger value="docs">Documentation</TabsTrigger>
          </TabsList>

          <TabsContent value="script" className="mt-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Template Script</h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopy(appliedScript || template.script, 'script')}
                >
                  {copiedSection === 'script' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <ScrollArea className="h-[400px] w-full rounded-md border bg-muted/50">
                <pre className="p-4 text-sm">
                  <code>{formatScript(appliedScript || template.script)}</code>
                </pre>
              </ScrollArea>
            </div>
          </TabsContent>

          <TabsContent value="parameters" className="mt-4">
            <ScrollArea className="h-[400px]">
              <div className="space-y-4">
                {template.parameters.map((param) => (
                  <div key={param.name} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <code className="text-sm font-mono bg-muted px-2 py-1 rounded">
                        {param.name}
                      </code>
                      <Badge variant={param.required ? 'default' : 'secondary'}>
                        {param.required ? 'Required' : 'Optional'}
                      </Badge>
                      <Badge variant="outline">{param.type}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground ml-2">
                      {param.description}
                    </p>
                    {param.default !== undefined && (
                      <div className="ml-2">
                        <span className="text-xs text-muted-foreground">Default: </span>
                        <code className="text-xs bg-muted px-1 py-0.5 rounded">
                          {JSON.stringify(param.default)}
                        </code>
                      </div>
                    )}
                    {param.validation && (
                      <div className="ml-2 text-xs text-muted-foreground">
                        {param.validation.pattern && (
                          <div>Pattern: {param.validation.pattern}</div>
                        )}
                        {param.validation.min !== undefined && (
                          <div>Min: {param.validation.min}</div>
                        )}
                        {param.validation.max !== undefined && (
                          <div>Max: {param.validation.max}</div>
                        )}
                        {param.validation.enum && (
                          <div>Options: {param.validation.enum.join(', ')}</div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="examples" className="mt-4">
            <ScrollArea className="h-[400px]">
              <div className="space-y-6">
                {template.examples.map((example, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">{example.title}</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopy(
                          JSON.stringify(example.parameters, null, 2),
                          `example-${index}`
                        )}
                      >
                        {copiedSection === `example-${index}` ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {example.description}
                    </p>
                    <div className="rounded-md border bg-muted/50 p-3">
                      <pre className="text-xs">
                        <code>{JSON.stringify(example.parameters, null, 2)}</code>
                      </pre>
                    </div>
                    {index < template.examples.length - 1 && (
                      <Separator className="mt-4" />
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="docs" className="mt-4">
            {template.documentation ? (
              <ScrollArea className="h-[400px]">
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <div className="whitespace-pre-wrap text-sm">
                    {template.documentation}
                  </div>
                </div>
              </ScrollArea>
            ) : (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  No additional documentation available for this template.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>
        </Tabs>

        <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
          <div>Return Type: <Badge variant="outline">{template.returnType}</Badge></div>
          {template.timeout && (
            <div>Timeout: <Badge variant="outline">{template.timeout / 1000}s</Badge></div>
          )}
          <div>Category: <Badge variant="outline">{template.category}</Badge></div>
        </div>
      </CardContent>
    </Card>
  );
};