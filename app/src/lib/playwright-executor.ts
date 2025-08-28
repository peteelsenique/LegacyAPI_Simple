import { Browser, chromium, Page, BrowserContext, Download } from 'playwright';
import { Endpoint } from '@/types/api';
import { ApiError } from '@/app/api/_lib/errors';
import { createClient } from '@/lib/supabase/client';
import { ExecutionLogRepository } from '@/lib/repositories/execution-log.repository';
import { Worker } from 'worker_threads';
import path from 'path';
import { FileDownloadResult, DownloadProgress } from '@/packages/shared/src/types/download.types';
import { createFileDownloadResult } from '@/lib/utils/file-download';
import * as fs from 'fs/promises';
import * as os from 'os';
import { TempFileService } from '@/lib/services/temp-file.service';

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
  downloadProgress?: DownloadProgress;
  tempFiles?: string[];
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
  private tempFileService = TempFileService.getInstance();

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
      // Cleanup temp files for active sessions
      if (session.id) {
        await this.tempFileService.cleanupExecution(session.id).catch(console.error);
      }
      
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
    
    // Shutdown temp file service
    await this.tempFileService.shutdown().catch(console.error);
    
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

      // Track downloads
      const downloads: Download[] = [];
      session.tempFiles = [];
      session.downloadProgress = {
        bytesDownloaded: 0,
        state: 'pending'
      };

      page.on('download', async (download: Download) => {
        downloads.push(download);
        session.downloadProgress = {
          bytesDownloaded: 0,
          state: 'downloading'
        };

        try {
          // Save to temp directory managed by service
          const tempDir = await this.tempFileService.createTempDir(sessionId);
          const tempPath = path.join(tempDir, download.suggestedFilename());
          session.tempFiles?.push(tempPath);
          
          await download.saveAs(tempPath);
          
          // Register with temp file service
          await this.tempFileService.registerTempFile(tempPath, sessionId);
          
          const stats = await fs.stat(tempPath);
          session.downloadProgress = {
            bytesDownloaded: stats.size,
            totalBytes: stats.size,
            percentage: 100,
            state: 'completed'
          };
        } catch (error) {
          session.downloadProgress = {
            bytesDownloaded: 0,
            state: 'failed',
            error: error instanceof Error ? error.message : 'Download failed'
          };
          throw error;
        }
      });

      // Build context object with enhanced download support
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
          download: async (url: string, options?: { waitForDownload?: boolean }): Promise<FileDownloadResult | null> => {
            // Navigate and trigger download
            const response = await page.goto(url, { waitUntil: 'networkidle' });
            
            if (options?.waitForDownload && downloads.length > 0) {
              // Wait for the most recent download to complete
              const download = downloads[downloads.length - 1];
              const tempPath = await download.path();
              
              if (tempPath) {
                const buffer = await fs.readFile(tempPath);
                const filename = download.suggestedFilename();
                
                const { result, error } = createFileDownloadResult(
                  buffer,
                  filename,
                  undefined,
                  { maxSizeBytes: 4.5 * 1024 * 1024 } // Vercel limit
                );
                
                if (error) {
                  throw new Error(error);
                }
                
                return result || null;
              }
            } else if (response) {
              // Direct response download
              const buffer = await response.body();
              const contentType = response.headers()['content-type'];
              const contentDisposition = response.headers()['content-disposition'];
              
              let filename = 'download';
              if (contentDisposition) {
                const match = /filename="?(.+?)"?(?:;|$)/.exec(contentDisposition);
                if (match) filename = match[1];
              } else {
                filename = path.basename(new URL(url).pathname) || 'download';
              }
              
              const { result, error } = createFileDownloadResult(
                buffer,
                filename,
                contentType,
                { maxSizeBytes: 4.5 * 1024 * 1024 }
              );
              
              if (error) {
                throw new Error(error);
              }
              
              return result || null;
            }
            
            return null;
          },
          getDownloadProgress: (): DownloadProgress => {
            return session.downloadProgress || { 
              bytesDownloaded: 0, 
              state: 'pending' 
            };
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
      
      // Don't create log with 'running' status as database doesn't support it
      // We'll create it after execution completes

      // Execute script - if it uses download helpers, run in main thread
      let result: any;
      const usesHelpers = endpoint.scriptCode.includes('download') || 
                         endpoint.scriptCode.includes('getDownloadProgress') ||
                         endpoint.scriptCode.includes('sleep');
      
      if (usesHelpers) {
        // Execute in main thread since we need access to helper functions
        try {
          const scriptFunction = new Function('context', endpoint.scriptCode);
          result = await Promise.race([
            scriptFunction(executionContext),
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error('SCRIPT_TIMEOUT')), endpoint.timeoutSeconds * 1000)
            )
          ]);
        } catch (error: any) {
          if (error.message === 'SCRIPT_TIMEOUT') {
            throw new ApiError(
              'SCRIPT_TIMEOUT',
              504,
              `Script execution timed out after ${endpoint.timeoutSeconds} seconds`
            );
          }
          throw error;
        }
      } else {
        // Execute in worker for better isolation
        // Create a serializable context without browser/page objects or functions
        const serializableContext = {
          request: executionContext.request,
          params: executionContext.request.params,
          config: executionContext.config
        };
        
        try {
          result = await this.executeInWorker(
            endpoint.scriptCode,
            serializableContext,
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
      }

      // Create execution log with success
      const duration = Date.now() - startTime;
      executionLog = await logRepository.create({
        endpointId: endpoint.id,
        endpointPath: endpoint.path,
        method: request.method,
        status: 'success',
        requestData: {
          method: request.method,
          params: request.params,
          headers: request.headers,
          ip: request.ip
        },
        responseData: {
          statusCode: 200,
          data: result
        },
        durationMs: duration,
        consoleLogs
      });

      // Update endpoint execution stats
      await this.updateEndpointStats(endpoint.id);

      // Check if result contains a file download
      if (result && result.file) {
        return {
          success: true,
          file: result.file,
          data: result.data,
          executionTime: duration
        };
      }

      // Check if downloads were triggered during script execution
      if (downloads.length > 0 && (result?.downloadCompleted || result?.downloadTriggered)) {
        const lastDownload = downloads[downloads.length - 1];
        const downloadPath = await lastDownload.path();
        
        if (downloadPath) {
          try {
            // Read the downloaded file
            const fileBuffer = await fs.readFile(downloadPath);
            const filename = lastDownload.suggestedFilename();
            
            // Use the file-download utility to detect MIME type
            const { detectMimeType } = await import('./utils/file-download');
            const mimeType = detectMimeType(filename, fileBuffer);
            
            // Return file based on format parameter
            if (request.params?.query?.format === 'json') {
              return {
                success: true,
                data: {
                  filename: filename,
                  mimeType: mimeType,
                  size: fileBuffer.length,
                  content: fileBuffer.toString('base64'),
                  encoding: 'base64'
                },
                executionTime: duration
              };
            }
            
            // Return file for direct download
            return {
              success: true,
              file: {
                buffer: fileBuffer,
                filename: filename,
                mimeType: mimeType
              },
              executionTime: duration
            };
          } catch (fileError: any) {
            console.error('Failed to read downloaded file:', fileError);
            // Fall back to returning the result without file
          }
        }
      }

      return {
        success: true,
        data: result,
        executionTime: duration
      };

    } catch (error: any) {
      const duration = Date.now() - startTime;

      // Create execution log with error
      const supabase = createClient();
      const logRepository = new ExecutionLogRepository(supabase);
      await logRepository.create({
        endpointId: endpoint.id,
        endpointPath: endpoint.path,
        method: request.method,
        status: error.code === 'SCRIPT_TIMEOUT' ? 'timeout' : 'failed',
        requestData: {
          method: request.method,
          params: request.params,
          headers: request.headers,
          ip: request.ip
        },
        errorMessage: error.message,
        errorCode: error.code,
        durationMs: duration,
        consoleLogs
      }).catch(console.error);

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
      // Cleanup temp files using service
      if (sessionId) {
        await this.tempFileService.cleanupExecution(sessionId).catch(console.error);
      }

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
      // Create worker with script - use absolute path from project root
      const workerPath = path.join(process.cwd(), 'src', 'lib', 'script-worker.js');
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