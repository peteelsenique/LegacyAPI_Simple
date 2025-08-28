'use client';

import { FC, useRef, useCallback, useEffect, useState } from 'react';
import Editor, { Monaco } from '@monaco-editor/react';
import { editor } from 'monaco-editor';
import { cn } from '@/lib/utils';
import { useTheme } from 'next-themes';

interface MonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  onValidate?: (markers: editor.IMarker[]) => void;
  className?: string;
  height?: string;
  readOnly?: boolean;
}

const MonacoEditor: FC<MonacoEditorProps> = ({
  value,
  onChange,
  onValidate,
  className,
  height = '500px',
  readOnly = false,
}) => {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const { theme, systemTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  
  // Update editor theme when theme changes
  useEffect(() => {
    if (mounted && editorRef.current && monacoRef.current) {
      const currentTheme = resolvedTheme || (theme === 'system' ? systemTheme : theme);
      const monacoTheme = currentTheme === 'light' ? 'vs' : 'vs-dark';
      monacoRef.current.editor.setTheme(monacoTheme);
    }
  }, [mounted, theme, systemTheme, resolvedTheme]);

  const handleEditorDidMount = useCallback((
    editor: editor.IStandaloneCodeEditor,
    monaco: Monaco
  ) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    
    // Set the correct theme immediately on mount
    const currentTheme = resolvedTheme || (theme === 'system' ? systemTheme : theme) || 'dark';
    const monacoTheme = currentTheme === 'light' ? 'vs' : 'vs-dark';
    monaco.editor.setTheme(monacoTheme);

    // Configure JavaScript language defaults
    monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
    });

    monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.ES2022,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.CommonJS,
      noEmit: true,
      allowJs: true,
      typeRoots: ['node_modules/@types'],
    });

    // Add Playwright type definitions
    monaco.languages.typescript.javascriptDefaults.addExtraLib(
      `
      declare global {
        interface Context {
          request: {
            method: string;
            params: Record<string, any>;
            body: any;
            headers: Record<string, string>;
            url: string;
            ip: string;
          };
          browser: any;
          page: {
            goto: (url: string, options?: any) => Promise<void>;
            waitForLoadState: (state?: string) => Promise<void>;
            waitForSelector: (selector: string, options?: any) => Promise<void>;
            click: (selector: string, options?: any) => Promise<void>;
            fill: (selector: string, value: string, options?: any) => Promise<void>;
            evaluate: (fn: Function, ...args: any[]) => Promise<any>;
            screenshot: (options?: any) => Promise<Buffer>;
            pdf: (options?: any) => Promise<Buffer>;
            content: () => Promise<string>;
            title: () => Promise<string>;
            url: () => string;
          };
          utils: {
            download: (url: string, options?: any) => Promise<Buffer>;
            sleep: (ms: number) => Promise<void>;
            log: (...args: any[]) => void;
          };
          config: {
            timeout: number;
            endpoint: {
              id: string;
              name: string;
              path: string;
            };
          };
        }
      }
      `,
      'context.d.ts'
    );

    // Set up validation listener
    if (onValidate) {
      const model = editor.getModel();
      if (model) {
        monaco.editor.onDidChangeMarkers((uris) => {
          const uri = model.uri;
          if (uris.includes(uri)) {
            const markers = monaco.editor.getModelMarkers({ resource: uri });
            onValidate(markers);
          }
        });
      }
    }

    // Configure keyboard shortcuts
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      // Trigger save - handled by parent component
      const event = new CustomEvent('monaco-save');
      window.dispatchEvent(event);
    });

    // Format on paste/type
    editor.updateOptions({
      formatOnPaste: true,
      formatOnType: true,
    });
  }, [onValidate, theme, systemTheme, resolvedTheme]);

  const handleChange = useCallback((value: string | undefined) => {
    onChange(value || '');
  }, [onChange]);

  // Determine the Monaco theme based on the current theme
  const getMonacoTheme = () => {
    // Use resolvedTheme if available, it gives the actual applied theme
    const currentTheme = resolvedTheme || (theme === 'system' ? systemTheme : theme) || 'dark';
    return currentTheme === 'light' ? 'vs' : 'vs-dark';
  };

  const editorOptions: editor.IStandaloneEditorConstructionOptions = {
    theme: getMonacoTheme(),
    fontSize: 14,
    minimap: { enabled: true },
    wordWrap: 'on',
    automaticLayout: true,
    suggestOnTriggerCharacters: true,
    quickSuggestions: {
      other: true,
      comments: true,
      strings: true,
    },
    folding: true,
    lineNumbers: 'on',
    renderLineHighlight: 'all',
    scrollBeyondLastLine: false,
    readOnly,
    tabSize: 2,
    insertSpaces: true,
    scrollbar: {
      vertical: 'visible',
      horizontal: 'visible',
      useShadows: false,
      verticalScrollbarSize: 10,
      horizontalScrollbarSize: 10,
    },
  };

  // Don't render the editor until theme is resolved to prevent flashing
  if (!mounted && typeof window !== 'undefined') {
    return (
      <div className={cn('border rounded-lg overflow-hidden', className)}>
        <div className="flex items-center justify-center h-full bg-muted" style={{ height }}>
          <div className="text-muted-foreground">Loading editor...</div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('border rounded-lg overflow-hidden', className)}>
      <Editor
        height={height}
        defaultLanguage="javascript"
        value={value}
        onChange={handleChange}
        onMount={handleEditorDidMount}
        options={editorOptions}
        loading={
          <div className="flex items-center justify-center h-full bg-muted">
            <div className="text-muted-foreground">Loading editor...</div>
          </div>
        }
      />
    </div>
  );
};

export default MonacoEditor;