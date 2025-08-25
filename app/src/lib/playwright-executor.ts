/**
 * PlaywrightExecutor - Manages browser instances and script execution
 * Implements browser pool management and execution context
 */

import { chromium, Browser, Page, BrowserContext } from 'playwright';
import { playwrightConfig } from './config/playwright-config';
import { SandboxExecutor } from './script-sandbox';
import { ScriptExecutionOptions } from '@/types/sandbox';

// Types for execution
export interface ExecutionRequest {
  method: string;
  params?: Record<string, any>;
  body?: any;
  headers?: Record<string, string>;
}

export interface ExecutionResult {
  success: boolean;
  data?: any;
  error?: string;
  executionTime: number;
  consoleLogs?: string[];
}

export interface Endpoint {
  id: string;
  path: string;
  method: string;
  name: string;
  scriptCode: string;
  timeoutSeconds: number;
  config?: {
    headers?: Record<string, string>;
    maxRetries?: number;
    rateLimit?: {
      requests: number;
      windowMs: number;
    };
  };
}

export interface ExecutionContext {
  request: ExecutionRequest;
  page: Page;
  browser: Browser;
  utils: {
    sleep: (ms: number) => Promise<void>;
    log: (msg: string) => void;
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

class PlaywrightExecutor {
  private static instance: PlaywrightExecutor;
  private browserPool: Browser[] = [];
  private availableBrowsers: Browser[] = [];
  private maxBrowsers: number;
  private isInitialized = false;
  private sandboxExecutor: SandboxExecutor;

  private constructor() {
    this.maxBrowsers = playwrightConfig.getMaxBrowsers();
    this.sandboxExecutor = new SandboxExecutor({
      memoryLimitMB: 256,
      timeoutSeconds: 30,
    });
  }

  public static getInstance(): PlaywrightExecutor {
    if (!PlaywrightExecutor.instance) {
      PlaywrightExecutor.instance = new PlaywrightExecutor();
    }
    return PlaywrightExecutor.instance;
  }

  /**
   * Initialize the browser pool
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    // Create initial browser instance
    const browser = await chromium.launch({
      headless: playwrightConfig.isHeadless(),
    });
    
    this.browserPool.push(browser);
    this.availableBrowsers.push(browser);
    this.isInitialized = true;
  }

  /**
   * Get a browser from the pool or create a new one if needed
   */
  private async getBrowser(): Promise<Browser> {
    // Initialize if not already done
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Check if there's an available browser
    if (this.availableBrowsers.length > 0) {
      const browser = this.availableBrowsers.pop()!;
      return browser;
    }

    // Create a new browser if under the limit
    if (this.browserPool.length < this.maxBrowsers) {
      const browser = await chromium.launch({
        headless: playwrightConfig.isHeadless(),
      });
      this.browserPool.push(browser);
      return browser;
    }

    // Wait for a browser to become available
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (this.availableBrowsers.length > 0) {
          clearInterval(checkInterval);
          const browser = this.availableBrowsers.pop()!;
          resolve(browser);
        }
      }, 100);
    });
  }

  /**
   * Return a browser to the pool
   */
  private releaseBrowser(browser: Browser): void {
    if (!this.availableBrowsers.includes(browser) && this.browserPool.includes(browser)) {
      this.availableBrowsers.push(browser);
    }
  }

  /**
   * Execute a script with the provided endpoint and request
   * This is a skeleton implementation - full implementation in Story 1.5
   */
  public async execute(
    endpoint: Endpoint,
    request: ExecutionRequest
  ): Promise<ExecutionResult> {
    const startTime = Date.now();
    const browser = await this.getBrowser();
    let page: Page | null = null;
    const consoleLogs: string[] = [];

    try {
      // Create a new page
      const context = await browser.newContext();
      page = await context.newPage();

      // Set up console log capture
      page.on('console', (msg) => {
        consoleLogs.push(`[${msg.type()}] ${msg.text()}`);
      });

      // Build execution context
      const executionContext: ExecutionContext = {
        request,
        page,
        browser,
        utils: {
          sleep: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
          log: (msg: string) => consoleLogs.push(`[log] ${msg}`),
        },
        config: {
          timeout: endpoint.timeoutSeconds,
          endpoint: {
            id: endpoint.id,
            name: endpoint.name,
            path: endpoint.path,
          },
        },
      };

      // Set page timeout
      const timeoutMs = playwrightConfig.getTimeoutMs(endpoint.timeoutSeconds);
      page.setDefaultTimeout(timeoutMs);

      // Prepare execution options for sandbox
      const executionOptions: ScriptExecutionOptions = {
        endpoint: {
          id: endpoint.id,
          name: endpoint.name,
          path: endpoint.path,
          timeoutSeconds: endpoint.timeoutSeconds,
        },
        request,
        page,
        browser,
      };

      // Execute script in sandbox
      const sandboxResult = await this.sandboxExecutor.executeWithContext(
        endpoint.scriptCode,
        executionOptions
      );

      // Merge console logs from page and sandbox
      const allLogs = [...consoleLogs];
      if (sandboxResult.logs) {
        allLogs.push(...sandboxResult.logs);
      }

      return {
        success: sandboxResult.success,
        data: sandboxResult.data,
        error: sandboxResult.error?.message,
        executionTime: sandboxResult.executionTime,
        consoleLogs: allLogs,
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        executionTime: Date.now() - startTime,
        consoleLogs,
      };
    } finally {
      // Clean up resources
      if (page) {
        await page.close().catch(() => {});
      }
      this.releaseBrowser(browser);
    }
  }

  /**
   * Cleanup all browser instances
   */
  public async cleanup(): Promise<void> {
    // Clean up sandbox executor
    if (this.sandboxExecutor) {
      await this.sandboxExecutor.dispose();
    }
    
    // Clean up browser pool
    for (const browser of this.browserPool) {
      try {
        await browser.close();
      } catch (error) {
        console.error('Error closing browser:', error);
      }
    }
    this.browserPool = [];
    this.availableBrowsers = [];
    this.isInitialized = false;
  }

  /**
   * Get pool statistics
   */
  public getPoolStats(): {
    total: number;
    available: number;
    inUse: number;
    maxBrowsers: number;
  } {
    return {
      total: this.browserPool.length,
      available: this.availableBrowsers.length,
      inUse: this.browserPool.length - this.availableBrowsers.length,
      maxBrowsers: this.maxBrowsers,
    };
  }
}

export const playwrightExecutor = PlaywrightExecutor.getInstance();