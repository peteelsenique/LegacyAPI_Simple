import { getQuickJS, QuickJSContext, QuickJSRuntime, QuickJSWASMModule } from 'quickjs-emscripten';
import { 
  ScriptContext, 
  ScriptExecutionOptions, 
  ExecutionResult,
  SandboxConfig as ISandboxConfig,
  ScriptUtils
} from '@/types/sandbox';

export type SandboxConfig = ISandboxConfig;
export type ScriptResult = ExecutionResult;

export class SandboxError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'SandboxError';
  }
}

export class SandboxExecutor {
  private quickjs: QuickJSWASMModule | null = null;
  private runtime: QuickJSRuntime | null = null;
  private config: Required<SandboxConfig>;
  
  constructor(config: SandboxConfig = {}) {
    this.config = {
      memoryLimitMB: config.memoryLimitMB ?? 256,
      timeoutSeconds: Math.min(Math.max(config.timeoutSeconds ?? 30, 5), 300),
      maxStackSize: config.maxStackSize ?? 1024 * 1024, // 1MB stack
    };
  }

  private async initialize(): Promise<void> {
    if (!this.quickjs) {
      this.quickjs = await getQuickJS();
    }
    
    // Create a new runtime with memory limits
    this.runtime = this.quickjs.newRuntime();
    
    // Set memory limit (convert MB to bytes)
    this.runtime.setMemoryLimit(this.config.memoryLimitMB * 1024 * 1024);
    
    // Set max stack size
    this.runtime.setMaxStackSize(this.config.maxStackSize);
    
    // Set interrupt handler for timeout
    let timeoutHandle: NodeJS.Timeout | null = null;
    this.runtime.setInterruptHandler(() => {
      if (timeoutHandle) {
        return true; // Interrupt execution
      }
      return false;
    });
    
    // Store timeout handle for later use
    (this.runtime as any)._timeoutHandle = timeoutHandle;
  }

  async executeScript(
    scriptCode: string,
    context: any,
    timeoutMs?: number
  ): Promise<ScriptResult> {
    const startTime = Date.now();
    const logs: string[] = [];
    const actualTimeout = timeoutMs ?? (this.config.timeoutSeconds * 1000);
    let status: 'success' | 'failed' | 'timeout' = 'failed';
    
    try {
      // Initialize if needed
      await this.initialize();
      
      if (!this.runtime) {
        throw new SandboxError('Runtime not initialized', 'RUNTIME_ERROR');
      }
      
      // Create a new context for this execution
      const vm = this.runtime.newContext();
      
      // Set up timeout
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          status = 'timeout';
          reject(new SandboxError(
            `Script execution timed out after ${actualTimeout}ms`,
            'TIMEOUT_ERROR'
          ));
        }, actualTimeout);
      });
      
      // Execute script with timeout
      const executionPromise = this.executeInContext(vm, scriptCode, context, logs);
      
      try {
        const result = await Promise.race([executionPromise, timeoutPromise]);
        status = 'success';
        
        return {
          success: true,
          status,
          data: result,
          executionTime: Date.now() - startTime,
          logs,
        };
      } finally {
        // Clean up context
        vm.dispose();
      }
    } catch (error: any) {
      // Determine status based on error code
      if (error.code === 'TIMEOUT_ERROR') {
        status = 'timeout';
      } else if (error.code === 'MEMORY_LIMIT_ERROR') {
        status = 'failed';
      }
      
      return {
        success: false,
        status,
        error: {
          message: error.message || 'Unknown error',
          code: error.code || 'EXECUTION_ERROR',
          stack: error.stack,
        },
        executionTime: Date.now() - startTime,
        logs,
      };
    } finally {
      // Ensure resources are cleaned up
      if (this.runtime) {
        // Force garbage collection if supported
        this.runtime.executePendingJobs();
      }
    }
  }

  private async executeInContext(
    vm: QuickJSContext,
    scriptCode: string,
    context: any,
    logs: string[]
  ): Promise<any> {
    // Set up security constraints - block dangerous globals
    this.setupSecurityConstraints(vm, logs);
    
    // Set up console.log capture
    const consoleLog = vm.newFunction('log', (...args) => {
      const message = args.map(arg => {
        const str = vm.getString(arg);
        arg.dispose();
        return str;
      }).join(' ');
      logs.push(message);
    });
    
    const consoleProp = vm.newObject();
    vm.setProp(consoleProp, 'log', consoleLog);
    vm.setProp(vm.global, 'console', consoleProp);
    consoleLog.dispose();
    consoleProp.dispose();
    
    // Inject context into VM
    const contextHandle = this.marshalToVM(vm, context);
    vm.setProp(vm.global, 'context', contextHandle);
    contextHandle.dispose();
    
    // Create a result capture mechanism
    const setResult = vm.newFunction('__setResult', (value) => {
      const result = vm.dump(value);
      value.dispose();
      return vm.newString(JSON.stringify(result));
    });
    vm.setProp(vm.global, '__setResult', setResult);
    setResult.dispose();
    
    // Wrap script to capture return value or last expression
    const wrappedScript = `
      (function() {
        let __result = undefined;
        try {
          // User script with result capture
          __result = (function() {
            ${scriptCode}
          })();
        } catch (e) {
          throw e;
        }
        // Return the result
        return __setResult(__result);
      })();
    `;
    
    // Execute the script
    const result = vm.evalCode(wrappedScript);
    
    if (result.error) {
      const error = vm.dump(result.error);
      result.error.dispose();
      
      // Check for specific error types
      if (error.message && error.message.includes('out of memory')) {
        throw new SandboxError(
          'Script exceeded memory limit',
          'MEMORY_LIMIT_ERROR',
          error
        );
      }
      
      throw new SandboxError(
        error.message || 'Script execution failed',
        'SCRIPT_ERROR',
        error
      );
    }
    
    // Get the result value
    let resultValue;
    if ('value' in result) {
      try {
        const resultStr = vm.getString(result.value);
        resultValue = JSON.parse(resultStr);
      } catch {
        resultValue = vm.dump(result.value);
      }
      result.value.dispose();
    } else {
      resultValue = undefined;
    }
    
    return resultValue;
  }

  private marshalToVM(vm: QuickJSContext, value: any): any {
    if (value === null || value === undefined) {
      return vm.undefined;
    }
    
    switch (typeof value) {
      case 'boolean':
        return value ? vm.true : vm.false;
      case 'number':
        return vm.newNumber(value);
      case 'string':
        return vm.newString(value);
      case 'object':
        if (Array.isArray(value)) {
          const arr = vm.newArray();
          value.forEach((item, index) => {
            const itemHandle = this.marshalToVM(vm, item);
            vm.setProp(arr, index, itemHandle);
            itemHandle.dispose();
          });
          return arr;
        } else {
          const obj = vm.newObject();
          for (const [key, val] of Object.entries(value)) {
            // Skip functions and complex objects for now
            if (typeof val !== 'function' && typeof val !== 'symbol') {
              const valHandle = this.marshalToVM(vm, val);
              vm.setProp(obj, key, valHandle);
              valHandle.dispose();
            }
          }
          return obj;
        }
      default:
        return vm.undefined;
    }
  }

  /**
   * Set up security constraints in the VM context
   */
  private setupSecurityConstraints(vm: QuickJSContext, logs: string[]): void {
    // List of dangerous Node.js globals to block
    const blockedGlobals = [
      'process',
      'require',
      'module',
      'exports',
      '__dirname',
      '__filename',
      'Buffer',
      'global',
      'setImmediate',
      'clearImmediate',
      'queueMicrotask',
      'fs',
      'child_process',
      'cluster',
      'crypto',
      'dgram',
      'dns',
      'http',
      'https',
      'net',
      'os',
      'path',
      'querystring',
      'readline',
      'repl',
      'stream',
      'tls',
      'tty',
      'url',
      'util',
      'v8',
      'vm',
      'worker_threads',
      'zlib'
    ];

    // Create a function that throws when accessed
    const createBlockedAccessor = (name: string) => {
      const blocker = vm.newFunction(name, () => {
        logs.push(`[SECURITY] Blocked access to '${name}'`);
        throw vm.newError(`Access to '${name}' is not allowed in sandbox`);
      });
      return blocker;
    };

    // Block each dangerous global
    blockedGlobals.forEach(globalName => {
      const blocker = createBlockedAccessor(globalName);
      vm.setProp(vm.global, globalName, vm.undefined);
      blocker.dispose();
    });

    // Override fetch and XMLHttpRequest to prevent network access
    const blockedFetch = vm.newFunction('fetch', () => {
      logs.push('[SECURITY] Blocked network access via fetch');
      throw vm.newError('Network access is not allowed. Use context.page for browser operations.');
    });
    vm.setProp(vm.global, 'fetch', blockedFetch);
    blockedFetch.dispose();

    const blockedXHR = vm.newFunction('XMLHttpRequest', () => {
      logs.push('[SECURITY] Blocked network access via XMLHttpRequest');
      throw vm.newError('Network access is not allowed. Use context.page for browser operations.');
    });
    vm.setProp(vm.global, 'XMLHttpRequest', blockedXHR);
    blockedXHR.dispose();

    // Block eval and Function constructor for additional security
    const blockedEval = vm.newFunction('eval', () => {
      logs.push('[SECURITY] Blocked eval usage');
      throw vm.newError('eval is not allowed in sandbox');
    });
    vm.setProp(vm.global, 'eval', blockedEval);
    blockedEval.dispose();

    // Monitor for sandbox escape attempts
    const originalToString = vm.getProp(vm.global, 'toString');
    const monitoredToString = vm.newFunction('toString', function(this: any) {
      const str = vm.dump(originalToString);
      if (str && str.includes('native code')) {
        logs.push('[SECURITY] Potential sandbox escape attempt detected');
      }
      return originalToString;
    });
    vm.setProp(vm.global, 'toString', monitoredToString);
    originalToString.dispose();
    monitoredToString.dispose();
  }

  async dispose(): Promise<void> {
    if (this.runtime) {
      this.runtime.dispose();
      this.runtime = null;
    }
    this.quickjs = null;
  }

  /**
   * Build a complete script context from execution options
   */
  static buildContext(options: ScriptExecutionOptions): ScriptContext {
    const utils: ScriptUtils = {
      sleep: async (ms: number) => {
        return new Promise(resolve => setTimeout(resolve, ms));
      },
      log: (message: string) => {
        console.log(`[Script]: ${message}`);
      },
      // Data transformation utilities
      parseJSON: (text: string) => {
        try {
          return JSON.parse(text);
        } catch (e) {
          throw new Error(`Failed to parse JSON: ${e}`);
        }
      },
      stringifyJSON: (obj: any, pretty: boolean = false) => {
        return pretty ? JSON.stringify(obj, null, 2) : JSON.stringify(obj);
      },
      base64Encode: (text: string) => {
        return Buffer.from(text, 'utf-8').toString('base64');
      },
      base64Decode: (encoded: string) => {
        return Buffer.from(encoded, 'base64').toString('utf-8');
      },
      formatDate: (date: Date | string, format: string = 'ISO') => {
        const d = typeof date === 'string' ? new Date(date) : date;
        switch (format) {
          case 'ISO':
            return d.toISOString();
          case 'UTC':
            return d.toUTCString();
          case 'DATE':
            return d.toDateString();
          case 'TIME':
            return d.toTimeString();
          case 'LOCALE':
            return d.toLocaleString();
          default:
            return d.toString();
        }
      },
      parseCSV: (text: string, delimiter: string = ',') => {
        const lines = text.trim().split('\n');
        return lines.map(line => {
          const values: string[] = [];
          let current = '';
          let inQuotes = false;
          
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === delimiter && !inQuotes) {
              values.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          values.push(current.trim());
          return values;
        });
      },
      extractNumbers: (text: string) => {
        const matches = text.match(/-?\d+\.?\d*/g);
        return matches ? matches.map(Number) : [];
      },
      sanitizeHTML: (html: string) => {
        // Basic HTML sanitization - remove script tags and event handlers
        return html
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/on\w+\s*=\s*"[^"]*"/gi, '')
          .replace(/on\w+\s*=\s*'[^']*'/gi, '')
          .replace(/javascript:/gi, '');
      }
    };

    const context: ScriptContext = {
      request: {
        method: options.request.method,
        params: options.request.params || {},
        body: options.request.body || null,
        headers: options.request.headers || {}
      },
      utils,
      config: {
        timeout: options.endpoint.timeoutSeconds * 1000,
        endpoint: {
          id: options.endpoint.id,
          name: options.endpoint.name,
          path: options.endpoint.path
        }
      }
    };

    // Add Playwright instances if provided
    if (options.page) {
      context.page = options.page;
    }
    if (options.browser) {
      context.browser = options.browser;
    }

    return context;
  }

  /**
   * Execute a script with proper context injection
   */
  async executeWithContext(
    scriptCode: string,
    options: ScriptExecutionOptions
  ): Promise<ScriptResult> {
    const context = SandboxExecutor.buildContext(options);
    return this.executeScript(scriptCode, context, options.endpoint.timeoutSeconds * 1000);
  }
}