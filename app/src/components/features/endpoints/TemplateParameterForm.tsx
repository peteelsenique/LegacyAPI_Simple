'use client';

import { FC, useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { Template, TemplateParameter } from '@/templates/playwright';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

interface TemplateParameterFormProps {
  template: Template;
  onSubmit: (values: Record<string, any>) => void;
  initialValues?: Record<string, any>;
}

const createSchemaForParameter = (param: TemplateParameter): z.ZodTypeAny => {
  let schema: z.ZodTypeAny;

  switch (param.type) {
    case 'string':
      schema = z.string();
      if (param.validation?.pattern) {
        schema = schema.regex(new RegExp(param.validation.pattern));
      }
      break;
    
    case 'number':
      schema = z.number();
      if (param.validation?.min !== undefined) {
        schema = schema.min(param.validation.min);
      }
      if (param.validation?.max !== undefined) {
        schema = schema.max(param.validation.max);
      }
      break;
    
    case 'boolean':
      schema = z.boolean();
      break;
    
    case 'object':
      schema = z.object({}).passthrough();
      break;
    
    case 'array':
      schema = z.array(z.any());
      break;
    
    default:
      schema = z.any();
  }

  if (!param.required) {
    schema = schema.optional();
  }

  if (param.validation?.enum) {
    schema = z.enum(param.validation.enum as [string, ...string[]]);
  }

  return schema;
};

export const TemplateParameterForm: FC<TemplateParameterFormProps> = ({
  template,
  onSubmit,
  initialValues = {},
}) => {
  const [jsonErrors, setJsonErrors] = useState<Record<string, string>>({});

  // Create dynamic schema based on template parameters
  const formSchema = z.object(
    template.parameters.reduce((acc, param) => {
      acc[param.name] = createSchemaForParameter(param);
      return acc;
    }, {} as Record<string, z.ZodTypeAny>)
  );

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: template.parameters.reduce((acc, param) => {
      acc[param.name] = initialValues[param.name] ?? param.default ?? 
        (param.type === 'boolean' ? false : 
         param.type === 'number' ? 0 : 
         param.type === 'object' ? {} : 
         param.type === 'array' ? [] : '');
      return acc;
    }, {} as Record<string, any>),
  });

  const handleJsonChange = (paramName: string, value: string, type: 'object' | 'array') => {
    try {
      const parsed = JSON.parse(value);
      if (type === 'array' && !Array.isArray(parsed)) {
        setJsonErrors({ ...jsonErrors, [paramName]: 'Value must be an array' });
        return;
      }
      if (type === 'object' && typeof parsed !== 'object') {
        setJsonErrors({ ...jsonErrors, [paramName]: 'Value must be an object' });
        return;
      }
      form.setValue(paramName, parsed);
      setJsonErrors({ ...jsonErrors, [paramName]: '' });
    } catch (e) {
      setJsonErrors({ ...jsonErrors, [paramName]: 'Invalid JSON' });
    }
  };

  const renderParameterField = (param: TemplateParameter) => {
    switch (param.type) {
      case 'boolean':
        return (
          <FormField
            key={param.name}
            control={form.control}
            name={param.name}
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <FormLabel>
                    {param.name}
                    {param.required && <span className="text-destructive ml-1">*</span>}
                  </FormLabel>
                  <FormDescription>{param.description}</FormDescription>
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
        );

      case 'number':
        return (
          <FormField
            key={param.name}
            control={form.control}
            name={param.name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {param.name}
                  {param.required && <span className="text-destructive ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    {...field}
                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                    min={param.validation?.min}
                    max={param.validation?.max}
                  />
                </FormControl>
                <FormDescription>{param.description}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case 'object':
      case 'array':
        return (
          <FormField
            key={param.name}
            control={form.control}
            name={param.name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {param.name}
                  {param.required && <span className="text-destructive ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={param.type === 'array' ? '["item1", "item2"]' : '{"key": "value"}'}
                    value={JSON.stringify(field.value, null, 2)}
                    onChange={(e) => handleJsonChange(param.name, e.target.value, param.type as 'object' | 'array')}
                    className="font-mono text-sm"
                    rows={5}
                  />
                </FormControl>
                <FormDescription>{param.description}</FormDescription>
                {jsonErrors[param.name] && (
                  <p className="text-sm font-medium text-destructive">
                    {jsonErrors[param.name]}
                  </p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      default: // string
        return (
          <FormField
            key={param.name}
            control={form.control}
            name={param.name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {param.name}
                  {param.required && <span className="text-destructive ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  {param.validation?.enum ? (
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors"
                      {...field}
                    >
                      <option value="">Select...</option>
                      {param.validation.enum.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : param.name.toLowerCase().includes('selector') || 
                     param.name.toLowerCase().includes('script') ? (
                    <Textarea
                      {...field}
                      rows={3}
                      className="font-mono text-sm"
                    />
                  ) : (
                    <Input
                      {...field}
                      type={param.validation?.pattern?.includes('https?') ? 'url' : 'text'}
                    />
                  )}
                </FormControl>
                <FormDescription>{param.description}</FormDescription>
                {param.validation && (
                  <div className="text-xs text-muted-foreground">
                    {param.validation.pattern && (
                      <div>Pattern: {param.validation.pattern}</div>
                    )}
                  </div>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        );
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Fill in the parameters below. Required fields are marked with an asterisk (*).
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          {template.parameters.map(renderParameterField)}
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => form.reset()}>
            Reset
          </Button>
          <Button type="submit">
            Apply Parameters
          </Button>
        </div>
      </form>
    </Form>
  );
};