import { Browser, Page } from 'playwright';
import { FileDownloadResult, DownloadProgress } from '@/packages/shared/src/types/download.types';

/**
 * Script execution context provided to user scripts
 */
export interface ScriptContext {
  /**
   * Request information
   */
  request: {
    method: string;
    params: Record<string, unknown>;
    body: unknown;
    headers: Record<string, string>;
    url: string;
    ip: string;
  };
  
  /**
   * Playwright browser instance
   */
  browser: Browser;
  
  /**
   * Playwright page instance
   */
  page: Page;
  
  /**
   * Utility functions
   */
  utils: {
    /**
     * Downloads a file from a URL
     * @param url - The URL to download from
     * @param options - Download options
     * @returns File download result or null if failed
     */
    download: (
      url: string, 
      options?: { waitForDownload?: boolean }
    ) => Promise<FileDownloadResult | null>;
    
    /**
     * Gets the current download progress
     * @returns Current download progress information
     */
    getDownloadProgress: () => DownloadProgress;
    
    /**
     * Sleeps for a specified number of milliseconds
     * @param ms - Number of milliseconds to sleep
     */
    sleep: (ms: number) => Promise<void>;
    
    /**
     * Logs a message to the execution console
     * @param message - Message to log
     */
    log: (message: string) => void;
  };
  
  /**
   * Configuration
   */
  config: {
    /**
     * Script execution timeout in seconds
     */
    timeout: number;
    
    /**
     * Endpoint information
     */
    endpoint: {
      id: string;
      name: string;
      path: string;
    };
  };
}

/**
 * Script execution result
 */
export interface ScriptResult {
  /**
   * Whether the script executed successfully
   */
  success: boolean;
  
  /**
   * Data to return (for JSON responses)
   */
  data?: any;
  
  /**
   * File to return (for file download responses)
   */
  file?: {
    buffer: Buffer;
    filename: string;
    mimeType?: string;
  };
  
  /**
   * Error information if script failed
   */
  error?: {
    code?: string;
    message: string;
    details?: any;
  };
}