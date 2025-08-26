import { Browser, chromium, Page, BrowserContext } from 'playwright';
import { Endpoint } from '@/types/api';
import { ApiError } from '@/app/api/_lib/errors';
import { createClient } from '@/lib/supabase/client';
import { ExecutionLogRepository } from '@/lib/repositories/execution-log.repository';
import { Worker } from 'worker_threads';
import path from 'path';

export interface ExecutionRequest {
  method: string;
  url: string;
  params: Record<string, unknown>;
  headers: Record<string, string>;
  body: unknown;
  ip: string;
  query?: Record<string, unknown>;
  path?: Record<string, string | string[]>;
}

export interface ExecutionResult {
  success: boolean;
  data?: any;
  error?: {
    code: string;
    message: string;
    details?: any;
    statusCode?: number;
  };
  file?: {
    buffer: Buffer;
    filename: string;
    mimeType?: string;
  };
  executionTime: number;
}

interface BrowserInfo {
  browser: Browser;
  useCount: number;
  lastUsed: Date;
}

interface ExecutionSession {
  id: string;
  startTime: number;
  endpointId: string;
  context?: BrowserContext;
  page?: Page;
}

export class PlaywrightExecutor {
  private browserPool: BrowserInfo[] = [];
  private activeSessions: Map<string, ExecutionSession> = new Map();
  private maxBrowsers = 5;
  private minBrowsers = 1;
  private maxUsesPerBrowser = 50;
  private idleTimeout = 30000; // 30 seconds
  private initialized = false;
  private cleanupInterval?: NodeJS.Timeout;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    // Create minimum number of browsers
    for (let i = 0; i < this.minBrowsers; i++) {
      await this.createBrowser();
    }

    // Start cleanup interval
    this.cleanupInterval = setInterval(() => {
      this.cleanupIdleBrowsers();
    }, 10000); // Check every 10 seconds

    this.initialized = true;
  }

  async shutdown(): Promise<void> {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }

    // Close all active sessions first
    for (const session of this.activeSessions.values()) {
      if (session.page) {
        await session.page.close().catch(console.error);
      }
      if (session.context) {
        await session.context.close().catch(console.error);
      }
    }
    this.activeSessions.clear();

    // Close all browsers
    for (const browserInfo of this.browserPool) {
      await browserInfo.browser.close().catch(console.error);
    }
    this.browserPool = [];
    this.initialized = false;
  }

  private async createBrowser(): Promise<BrowserInfo> {
    const browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });

    const browserInfo: BrowserInfo = {
      browser,
      useCount: 0,
      lastUsed: new Date()
    };

    this.browserPool.push(browserInfo);
    return browserInfo;
  }

  private async getBrowser(): Promise<BrowserInfo> {
    // Find available browser with lowest use count
    let availableBrowser = this.browserPool
      .filter(b => b.useCount < this.maxUsesPerBrowser)
      .sort((a, b) => a.useCount - b.useCount)[0];

    // Create new browser if needed and under limit
    if (!availableBrowser && this.browserPool.length < this.maxBrowsers) {
      availableBrowser = await this.createBrowser();
    }

    // If still no browser available, wait and retry
    if (!availableBrowser) {
      throw new ApiError(
        'BROWSER_POOL_EXHAUSTED',
        503,
        'Browser pool exhausted, please try again later'
      );
    }

    availableBrowser.useCount++;
    availableBrowser.lastUsed = new Date();
    return availableBrowser;
  }

  private async releaseBrowser(browserInfo: BrowserInfo): Promise<void> {
    // Check if browser needs recycling
    if (browserInfo.useCount >= this.maxUsesPerBrowser) {
      const index = this.browserPool.indexOf(browserInfo);
      if (index > -1) {
        this.browserPool.splice(index, 1);
        await browserInfo.browser.close();

        // Maintain minimum browsers
        if (this.browserPool.length < this.minBrowsers) {
          await this.createBrowser();
        }
      }
    }
  }

  private cleanupIdleBrowsers(): void {
    const now = Date.now();
    const browsersToClose: BrowserInfo[] = [];

    for (const browserInfo of this.browserPool) {
      const idleTime = now - browserInfo.lastUsed.getTime();
      if (idleTime > this.idleTimeout && this.browserPool.length > this.minBrowsers) {
        browsersToClose.push(browserInfo);
      }
    }

    for (const browserInfo of browsersToClose) {
      const index = this.browserPool.indexOf(browserInfo);
      if (index > -1) {
        this.browserPool.splice(index, 1);
        browserInfo.browser.close().catch(console.error);
      }
    }
  }

  async execute(endpoint: Endpoint, request: ExecutionRequest): Promise<ExecutionResult> {
    // Check concurrent executions
    if (this.activeSessions.size >= this.maxBrowsers) {
      throw new ApiError(
        'CONCURRENT_LIMIT_EXCEEDED',
        429,
        'Too many concurrent executions, please try again later'
      );
    }

    const sessionId = `${endpoint.id}-${Date.now()}`;
    const startTime = Date.now();
    const session: ExecutionSession = {
      id: sessionId,
      startTime,
      endpointId: endpoint.id
    };

    this.activeSessions.set(sessionId, session);

    let browserInfo: BrowserInfo | null = null;
    let page: Page | null = null;
    let context: BrowserContext | null = null;
    let consoleLogs: string[] = [];
    let executionLog: any = null;

    try {
      // Get browser from pool
      browserInfo = await this.getBrowser();
      
      // Create new context and page
      context = await browserInfo.browser.newContext();
      page = await context.newPage();

      // Capture console logs
      page.on('console', msg => {
        consoleLogs.push(`[${msg.type()}] ${msg.text()}`);
      });

      // Build context object
      const executionContext = {
        request: {
          method: request.method,
          params: request.params,
          body: request.body,
          headers: request.headers,
          url: request.url,
          ip: request.ip
        },
        browser: browserInfo.browser,
        page,
        utils: {
          download: async (url: string): Promise<Buffer> => {
            const response = await page.goto(url);
            if (!response) throw new Error('Failed to navigate to download URL');
            return await response.body();
          },
          sleep: (ms: number): Promise<void> => {
            return new Promise(resolve => setTimeout(resolve, ms));
          },
          log: (message: string): void => {
            consoleLogs.push(`[script] ${message}`);
          }
        },
        config: {
          timeout: endpoint.timeoutSeconds,
          endpoint: {
            id: endpoint.id,
            name: endpoint.name,
            path: endpoint.path
          }
        }
      };

      // Create execution log
      const supabase = createClient();
      const logRepository = new ExecutionLogRepository(supabase);
      
      executionLog = await logRepository.create({
        endpointId: endpoint.id,
        endpointPath: endpoint.path,
        method: request.method,
        status: 'running',
        requestData: {
          method: request.method,
          params: request.params,
          headers: request.headers,
          ip: request.ip
        }
      });

      // Execute script in sandboxed worker
      let result: any;
      try {
        result = await this.executeInWorker(
          endpoint.scriptCode,
          executionContext,
          endpoint.timeoutSeconds * 1000,
          consoleLogs
        );
      } catch (workerError: any) {
        if (workerError.code === 'TIMEOUT') {
          throw new ApiError(
            'SCRIPT_TIMEOUT',
            504,
            `Script execution timed out after ${endpoint.timeoutSeconds} seconds`
          );
        }
        throw workerError;
      }

      // Update execution log with success
      const duration = Date.now() - startTime;
      await logRepository.update(executionLog.id, {
        status: 'success',
        responseData: {
          statusCode: 200,
          data: result
        },
        durationMs: duration,
        consoleLogs
      });

      // Update endpoint execution stats
      await this.updateEndpointStats(endpoint.id);

      return {
        success: true,
        data: result,
        executionTime: duration
      };

    } catch (error: any) {
      const duration = Date.now() - startTime;

      // Update execution log with error
      if (executionLog) {
        const supabase = createClient();
        const logRepository = new ExecutionLogRepository(supabase);
        await logRepository.update(executionLog.id, {
          status: error.code === 'SCRIPT_TIMEOUT' ? 'timeout' : 'failed',
          errorMessage: error.message,
          errorCode: error.code,
          durationMs: duration,
          consoleLogs
        }).catch(console.error);
      }

      // Format error response
      if (error instanceof ApiError) {
        return {
          success: false,
          error: {
            code: error.code,
            message: error.message,
            statusCode: error.statusCode,
            details: error.details
          },
          executionTime: duration
        };
      }

      return {
        success: false,
        error: {
          code: 'EXECUTION_ERROR',
          message: error.message || 'Script execution failed',
          details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
          statusCode: 500
        },
        executionTime: duration
      };

    } finally {
      // Cleanup resources
      if (page) {
        await page.close().catch(console.error);
      }
      if (context) {
        await context.close().catch(console.error);
      }
      if (browserInfo) {
        await this.releaseBrowser(browserInfo);
      }

      // Remove from active sessions
      this.activeSessions.delete(sessionId);
    }
  }

  private executeInWorker(
    scriptCode: string,
    context: any,
    timeoutMs: number,
    consoleLogs: string[]
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      // Create worker with script
      const workerPath = path.join(__dirname, 'script-worker.js');
      const worker = new Worker(workerPath);

      // Set timeout
      const timeout = setTimeout(() => {
        worker.terminate();
        reject({ code: 'TIMEOUT', message: 'Script execution timed out' });
      }, timeoutMs);

      // Listen for messages from worker
      worker.on('message', (message) => {
        if (message.type === 'log') {
          consoleLogs.push(message.data);
        } else if (message.type === 'result') {
          clearTimeout(timeout);
          worker.terminate();
          resolve(message.data);
        } else if (message.type === 'error') {
          clearTimeout(timeout);
          worker.terminate();
          reject(message.error);
        }
      });

      // Handle worker errors
      worker.on('error', (error) => {
        clearTimeout(timeout);
        worker.terminate();
        reject(error);
      });

      // Send script to worker
      worker.postMessage({
        scriptCode,
        context,
        timeoutMs
      });
    });
  }

  private async updateEndpointStats(endpointId: string): Promise<void> {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('endpoints')
        .update({
          last_executed_at: new Date().toISOString(),
          execution_count: supabase.sql`execution_count + 1`
        })
        .eq('id', endpointId);

      if (error) {
        console.error('Failed to update endpoint stats:', error);
      }
    } catch (error) {
      // Non-critical error, just log it
      console.error('Failed to update endpoint stats:', error);
    }
  }
}