'use client';

import { FC, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2 } from 'lucide-react';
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

import MonacoEditor from '@/components/features/editor/MonacoEditor';
import ScriptTemplateSelector from '@/components/features/editor/ScriptTemplateSelector';
import TestPanel from '@/components/features/endpoints/TestPanel';
import useUnsavedChanges from '@/hooks/useUnsavedChanges';
import { endpointService } from '@/services/endpoint.service';
import { validationService } from '@/services/validation.service';
import type { Endpoint, TestResult, TestExample, TestEndpointRequest } from '@legacyapi/shared';

const endpointSchema = z.object({
  path: z
    .string()
    .min(1, 'Path is required')
    .regex(
      /^\/api\/[a-z0-9-\/]+$/,
      'Path must start with /api/ and contain only lowercase letters, numbers, hyphens, and slashes'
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
});

type EndpointFormData = z.infer<typeof endpointSchema>;

interface EndpointFormProps {
  mode: 'create' | 'edit';
  initialData?: Endpoint;
}

const EndpointForm: FC<EndpointFormProps> = ({ mode, initialData }) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [scriptErrors, setScriptErrors] = useState<string[]>([]);
  const [isTestPanelOpen, setIsTestPanelOpen] = useState(false);
  const [testExamples, setTestExamples] = useState<TestExample[]>(initialData?.testExamples || []);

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
        }
      : {
          path: '/api/',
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

  const validateScript = async (code: string) => {
    const errors = await validationService.validateJavaScript(code);
    setScriptErrors(errors);
  };

  const onSubmit = async (data: EndpointFormData) => {
    if (scriptErrors.length > 0) {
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

  const handleTemplateSelect = (template: string) => {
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
    validateScript(template);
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
                    <Input placeholder="/api/my-endpoint" {...field} />
                  </FormControl>
                  <FormDescription>
                    Must start with /api/ and use lowercase letters, numbers,
                    hyphens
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
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Describe what this endpoint does..."
                    className="resize-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Active</FormLabel>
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

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <FormLabel>Playwright Script</FormLabel>
              <ScriptTemplateSelector onSelectTemplate={handleTemplateSelect} />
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
                        validateScript(value);
                      }}
                      height="500px"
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
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsTestPanelOpen(!isTestPanelOpen)}
              className="w-full sm:w-auto"
            >
              {isTestPanelOpen ? 'Hide' : 'Show'} Test Panel
            </Button>

            <div className="flex gap-2 sm:gap-4 w-full sm:w-auto">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/endpoints')}
                className="flex-1 sm:flex-none"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isLoading || scriptErrors.length > 0}
                className="flex-1 sm:flex-none"
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {mode === 'create' ? 'Create Endpoint' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </form>
      </Form>

      {isTestPanelOpen && (
        <TestPanel
          scriptCode={form.watch('scriptCode')}
          timeoutSeconds={form.watch('timeoutSeconds')}
          endpointId={initialData?.id}
          endpointPath={form.watch('path')}
          method={form.watch('method')}
          testExamples={testExamples}
          onSaveExample={handleSaveTestExample}
          onTestExecute={handleTestExecute}
        />
      )}
    </div>
  );
};

export default EndpointForm;