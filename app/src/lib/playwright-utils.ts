/**
 * Utility functions for Playwright script execution
 * Provides helper functions and context builders
 */

import { Page, Browser } from 'playwright';
import { playwrightConfig } from './config/playwright-config';

/**
 * Sleep utility - pause execution for specified milliseconds
 */
export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

/**
 * Create a timeout wrapper for async functions
 */
export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  errorMessage = 'Operation timed out'
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(errorMessage)), timeoutMs)
    ),
  ]);
}

/**
 * Safe page cleanup - ensures page is closed without throwing
 */
export async function safePageClose(page: Page | null): Promise<void> {
  if (!page) return;
  
  try {
    if (!page.isClosed()) {
      await page.close();
    }
  } catch (error) {
    // Silently ignore close errors
    console.debug('Page close error (ignored):', error);
  }
}

/**
 * Safe browser cleanup - ensures browser resources are released
 */
export async function safeBrowserClose(browser: Browser | null): Promise<void> {
  if (!browser) return;
  
  try {
    if (browser.isConnected()) {
      await browser.close();
    }
  } catch (error) {
    // Silently ignore close errors
    console.debug('Browser close error (ignored):', error);
  }
}

/**
 * Create console log collector for a page
 */
export function setupConsoleCollection(page: Page): string[] {
  const logs: string[] = [];
  
  page.on('console', (msg) => {
    const type = msg.type();
    const text = msg.text();
    logs.push(`[${type}] ${text}`);
  });
  
  page.on('pageerror', (error) => {
    logs.push(`[error] ${error.message}`);
  });
  
  page.on('requestfailed', (request) => {
    logs.push(`[network] Request failed: ${request.url()}`);
  });
  
  return logs;
}

/**
 * Build a safe execution wrapper with timeout and cleanup
 */
export async function executeWithSafety<T>(
  timeoutSeconds: number,
  operation: () => Promise<T>,
  cleanup: () => Promise<void>
): Promise<T> {
  const timeoutMs = playwrightConfig.getTimeoutMs(timeoutSeconds);
  
  try {
    return await withTimeout(
      operation(),
      timeoutMs,
      `Execution timeout after ${timeoutSeconds} seconds`
    );
  } finally {
    // Always run cleanup, even if operation times out
    await cleanup().catch(error => {
      console.debug('Cleanup error (ignored):', error);
    });
  }
}

/**
 * Validate and sanitize timeout value
 */
export function validateTimeout(timeoutSeconds: number): number {
  return playwrightConfig.validateTimeout(timeoutSeconds);
}

/**
 * Create execution context utilities
 */
export function createExecutionUtils(consoleLogs: string[]) {
  return {
    sleep,
    log: (msg: string) => {
      consoleLogs.push(`[log] ${msg}`);
    },
    info: (msg: string) => {
      consoleLogs.push(`[info] ${msg}`);
    },
    warn: (msg: string) => {
      consoleLogs.push(`[warn] ${msg}`);
    },
    error: (msg: string) => {
      consoleLogs.push(`[error] ${msg}`);
    },
    debug: (msg: string) => {
      if (playwrightConfig.isDevelopment()) {
        consoleLogs.push(`[debug] ${msg}`);
      }
    },
  };
}

/**
 * Memory usage helper for monitoring
 */
export function getMemoryUsageMB(): number {
  const usage = process.memoryUsage();
  return Math.round(usage.heapUsed / 1024 / 1024);
}

/**
 * Check if memory usage exceeds limit
 */
export function isMemoryExceeded(): boolean {
  const currentMB = getMemoryUsageMB();
  const limitMB = playwrightConfig.getMemoryLimitMB();
  return currentMB > limitMB;
}

export default {
  sleep,
  withTimeout,
  safePageClose,
  safeBrowserClose,
  setupConsoleCollection,
  executeWithSafety,
  validateTimeout,
  createExecutionUtils,
  getMemoryUsageMB,
  isMemoryExceeded,
};