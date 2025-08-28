'use client';

import { FC, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, FileCode, X, Copy, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

import MonacoEditor from '@/components/features/editor/MonacoEditor';
import TestPanel from '@/components/features/endpoints/TestPanel';
import { TemplateSelector } from './TemplateSelector';
import { TemplatePreview } from './TemplatePreview';
import { TemplateParameterForm } from './TemplateParameterForm';
import useUnsavedChanges from '@/hooks/useUnsavedChanges';
import { endpointService } from '@/services/endpoint.service';
import { validationService } from '@/services/validation.service';
import { templateManager, Template } from '@/templates/playwright';
import type { Endpoint, TestResult, TestExample, TestEndpointRequest } from '@legacyapi/shared';

const endpointSchema = z.object({
  path: z
    .string()
    .min(1, 'Path is required')
    .regex(
      /^\/[a-z0-9-\/]+$/,
      'Path must start with / and contain only lowercase letters, numbers, hyphens, and slashes'
    ),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']),
  name: z
    .string()
    .min(1, 'Name is required')
    .max(255, 'Name must be less than 255 characters'),
  description: z.string().optional(),
  scriptCode: z.string().min(1, 'Script code is required'),
  timeoutSeconds: z
    .number()
    .min(5, 'Timeout must be at least 5 seconds')
    .max(300, 'Timeout cannot exceed 300 seconds'),
  isActive: z.boolean(),
  templateId: z.string().optional(),
  templateParams: z.record(z.any()).optional(),
});

type EndpointFormData = z.infer<typeof endpointSchema>;

interface EndpointFormProps {
  mode: 'create' | 'edit';
  initialData?: Endpoint;
}

const EndpointFormWithTemplates: FC<EndpointFormProps> = ({ mode, initialData }) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [scriptErrors, setScriptErrors] = useState<string[]>([]);
  const [isTestPanelOpen, setIsTestPanelOpen] = useState(false);
  const [testExamples, setTestExamples] = useState<TestExample[]>(initialData?.testExamples || []);
  
  // Template states
  const [isTemplateSelectorOpen, setIsTemplateSelectorOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [isTemplateParamsOpen, setIsTemplateParamsOpen] = useState(false);
  const [appliedTemplateScript, setAppliedTemplateScript] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState(false);

  const form = useForm<EndpointFormData>({
    resolver: zodResolver(endpointSchema),
    defaultValues: initialData
      ? {
          path: initialData.path,
          method: initialData.method as EndpointFormData['method'],
          name: initialData.name,
          description: initialData.description || '',
          scriptCode: initialData.scriptCode,
          timeoutSeconds: initialData.timeoutSeconds,
          isActive: initialData.isActive,
          templateId: initialData.templateId,
          templateParams: initialData.templateParams,
        }
      : {
          path: '/',
          method: 'GET',
          name: '',
          description: '',
          scriptCode: '',
          timeoutSeconds: 30,
          isActive: true,
        },
  });

  const { isDirty, setIsDirty } = useUnsavedChanges(
    form.formState.isDirty,
    'You have unsaved changes. Are you sure you want to leave?'
  );

  // Listen for Monaco save event
  useEffect(() => {
    const handleSave = () => {
      if (form.formState.isValid && scriptErrors.length === 0) {
        form.handleSubmit(onSubmit)();
      }
    };

    window.addEventListener('monaco-save', handleSave);
    return () => {
      window.removeEventListener('monaco-save', handleSave);
    };
  }, [form, scriptErrors]);

  // Load template if editing endpoint with template
  useEffect(() => {
    if (initialData?.templateId) {
      const template = templateManager.getTemplate(initialData.templateId);
      if (template) {
        setSelectedTemplate(template);
      }
    }
  }, [initialData]);

  const validateScript = async (code: string) => {
    const errors = await validationService.validateJavaScript(code);
    // Filter out warnings (they start with "Warning:")
    const realErrors = errors.filter(e => !e.startsWith('Warning:'));
    setScriptErrors(errors); // Still show all messages including warnings
    return realErrors; // Return only real errors
  };

  const onSubmit = async (data: EndpointFormData) => {
    // Only check for real errors, not warnings
    const realErrors = scriptErrors.filter(e => !e.startsWith('Warning:'));
    if (realErrors.length > 0) {
      toast.error('Please fix script syntax errors before saving');
      return;
    }

    setIsLoading(true);
    try {
      let endpoint;
      if (mode === 'create') {
        // Include test examples for new endpoints
        const createData = {
          ...data,
          testExamples: testExamples.length > 0 ? testExamples : undefined,
        };
        endpoint = await endpointService.create(createData);
        toast.success('Endpoint created successfully');
        setIsDirty(false);
        router.push(`/endpoints/${endpoint.id}`);
      } else if (initialData) {
        endpoint = await endpointService.update(initialData.id, data);
        toast.success('Endpoint updated successfully');
        setIsDirty(false);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to save endpoint'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLegacyTemplateSelect = (template: string) => {
    const currentCode = form.getValues('scriptCode');
    if (currentCode && currentCode.trim()) {
      if (
        !confirm(
          'This will replace your current code. Are you sure you want to continue?'
        )
      ) {
        return;
      }
    }
    form.setValue('scriptCode', template, { shouldDirty: true });
    form.setValue('templateId', undefined);
    form.setValue('templateParams', undefined);
    setSelectedTemplate(null);
    validateScript(template);
  };

  const handleTemplateSelect = (template: Template) => {
    setSelectedTemplate(template);
    setIsTemplateSelectorOpen(false);
    
    // If template has required parameters, open parameter form
    const hasRequiredParams = template.parameters.some(p => p.required);
    if (hasRequiredParams) {
      setIsTemplateParamsOpen(true);
    } else {
      // Apply template with defaults
      applyTemplate(template, {});
    }
  };

  const handleTemplateParametersSubmit = (params: Record<string, any>) => {
    if (selectedTemplate) {
      applyTemplate(selectedTemplate, params);
      setIsTemplateParamsOpen(false);
    }
  };

  const applyTemplate = (template: Template, params: Record<string, any>) => {
    try {
      const result = templateManager.applyTemplate(template.id, params);
      if (result) {
        const currentCode = form.getValues('scriptCode');
        if (currentCode && currentCode.trim() && currentCode !== appliedTemplateScript) {
          if (!confirm('This will replace your current code. Are you sure?')) {
            return;
          }
        }

        form.setValue('scriptCode', result.script, { shouldDirty: true });
        form.setValue('templateId', template.id);
        form.setValue('templateParams', params);
        setAppliedTemplateScript(result.script);
        validateScript(result.script);
        
        // Auto-populate name if empty
        if (!form.getValues('name')) {
          form.setValue('name', template.name);
        }

        // Set appropriate return type based on template
        if (template.returnType === 'file' && form.getValues('method') !== 'GET') {
          form.setValue('method', 'GET');
        }

        toast.success('Template applied successfully');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to apply template');
    }
  };

  const clearTemplate = () => {
    if (confirm('This will clear the template association. The script will remain. Continue?')) {
      form.setValue('templateId', undefined);
      form.setValue('templateParams', undefined);
      setSelectedTemplate(null);
      setAppliedTemplateScript(null);
    }
  };

  const handleTestExecute = async (request: TestEndpointRequest): Promise<TestResult> => {
    try {
      const result = await endpointService.testEndpoint(request);
      return result;
    } catch (error) {
      return {
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Test execution failed',
        durationMs: 0,
        consoleLogs: [],
      };
    }
  };

  const handleSaveTestExample = async (example: TestExample): Promise<void> => {
    if (mode === 'edit' && initialData?.id) {
      try {
        const updatedEndpoint = await endpointService.saveTestExample(initialData.id, example);
        setTestExamples(updatedEndpoint.testExamples || []);
        toast.success('Test example saved successfully');
      } catch (error) {
        toast.error('Failed to save test example');
        throw error;
      }
    } else {
      // For new endpoints, store locally until saved
      if (testExamples.length >= 5) {
        toast.error('Maximum of 5 test examples allowed');
        throw new Error('Maximum examples reached');
      }
      setTestExamples([...testExamples, example]);
      toast.success('Test example saved (will be persisted when endpoint is created)');
    }
  };

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Endpoint Name</FormLabel>
                  <FormControl>
                    <Input placeholder="My Automation Endpoint" {...field} />
                  </FormControl>
                  <FormDescription>
                    A descriptive name for this endpoint
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="path"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Path</FormLabel>
                  <FormControl>
                    <Input placeholder="/samples/my-endpoint" {...field} />
                  </FormControl>
                  {field.value && field.value !== '/' && (
                    <div className="mt-2 p-2 bg-muted rounded-md">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground mb-1">Actual endpoint URL:</p>
                          <code className="text-sm font-mono">/api/execute{field.value}</code>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(`/api/execute${field.value}`);
                            setCopiedPath(true);
                            setTimeout(() => setCopiedPath(false), 2000);
                          }}
                        >
                          {copiedPath ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                  <FormDescription>
                    Must start with / and use lowercase letters, numbers, hyphens
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="method"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>HTTP Method</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select method" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="GET">GET</SelectItem>
                      <SelectItem value="POST">POST</SelectItem>
                      <SelectItem value="PUT">PUT</SelectItem>
                      <SelectItem value="DELETE">DELETE</SelectItem>
                      <SelectItem value="PATCH">PATCH</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The HTTP method this endpoint will respond to
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="timeoutSeconds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Timeout (seconds): {field.value}</FormLabel>
                  <FormControl>
                    <Slider
                      min={5}
                      max={300}
                      step={5}
                      value={[field.value]}
                      onValueChange={(value) => field.onChange(value[0])}
                      className="mt-2"
                    />
                  </FormControl>
                  <FormDescription>
                    Maximum execution time for the script
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="lg:col-span-2">
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe what this endpoint does..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Optional description of the endpoint's purpose
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm lg:col-span-2">
                  <div className="space-y-0.5">
                    <FormLabel>Active</FormLabel>
                    <FormDescription>
                      Enable or disable this endpoint
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          {/* Template Section */}
          <Card>
            <CardHeader>
              <CardTitle>Playwright Script</CardTitle>
              <CardDescription>
                Use a template or write custom Playwright automation code
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedTemplate && (
                <Alert>
                  <FileCode className="h-4 w-4" />
                  <AlertDescription className="flex items-center justify-between">
                    <span>
                      Using template: <strong>{selectedTemplate.name}</strong>
                    </span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsTemplateParamsOpen(true)}
                      >
                        Customize
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clearTemplate}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsTemplateSelectorOpen(true)}
                >
                  <FileCode className="mr-2 h-4 w-4" />
                  Choose Template
                </Button>
              </div>

              <FormField
                control={form.control}
                name="scriptCode"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <MonacoEditor
                        value={field.value}
                        onChange={(value) => {
                          field.onChange(value);
                          validateScript(value || '');
                        }}
                        onSave={() => {
                          window.dispatchEvent(new CustomEvent('monaco-save'));
                        }}
                        height="400px"
                        language="javascript"
                      />
                    </FormControl>
                    {scriptErrors.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {scriptErrors.map((error, index) => (
                          <p key={index} className="text-sm text-destructive">
                            {error}
                          </p>
                        ))}
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsTestPanelOpen(true)}
                disabled={!form.getValues('scriptCode') || scriptErrors.length > 0}
              >
                Test Endpoint
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {mode === 'create' ? 'Create Endpoint' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </form>
      </Form>

      {/* Template Selector Dialog */}
      <Dialog open={isTemplateSelectorOpen} onOpenChange={setIsTemplateSelectorOpen}>
        <DialogContent className="max-w-5xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Choose a Template</DialogTitle>
            <DialogDescription>
              Select a pre-built template to quickly create your endpoint
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-auto">
            <TemplateSelector
              onSelect={handleTemplateSelect}
              onCancel={() => setIsTemplateSelectorOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Template Parameters Dialog */}
      {selectedTemplate && (
        <Dialog open={isTemplateParamsOpen} onOpenChange={setIsTemplateParamsOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Customize Template Parameters</DialogTitle>
              <DialogDescription>
                Configure the parameters for {selectedTemplate.name}
              </DialogDescription>
            </DialogHeader>
            <TemplateParameterForm
              template={selectedTemplate}
              onSubmit={handleTemplateParametersSubmit}
              initialValues={form.getValues('templateParams') || {}}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Test Panel */}
      {isTestPanelOpen && (
        <TestPanel
          endpoint={{
            path: form.getValues('path'),
            method: form.getValues('method') as any,
            scriptCode: form.getValues('scriptCode'),
            timeoutSeconds: form.getValues('timeoutSeconds'),
          }}
          isOpen={isTestPanelOpen}
          onClose={() => setIsTestPanelOpen(false)}
          onExecute={handleTestExecute}
          onSaveExample={handleSaveTestExample}
          savedExamples={testExamples}
        />
      )}
    </div>
  );
};

export default EndpointFormWithTemplates;