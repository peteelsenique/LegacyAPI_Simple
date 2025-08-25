/**
 * Playwright configuration management
 * Centralizes configuration for browser automation per coding standards
 */

interface PlaywrightConfig {
  memoryLimitMB: number;
  minTimeoutSeconds: number;
  maxTimeoutSeconds: number;
  defaultTimeoutSeconds: number;
  maxBrowsers: number;
  headless: boolean;
  isDevelopment: boolean;
}

class PlaywrightConfigManager {
  private static instance: PlaywrightConfigManager;
  private config: PlaywrightConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  private loadConfig(): PlaywrightConfig {
    // Environment variables for optional overrides
    const memoryLimitMB = process.env.PLAYWRIGHT_MEMORY_LIMIT_MB 
      ? parseInt(process.env.PLAYWRIGHT_MEMORY_LIMIT_MB, 10) 
      : 256;
    
    const minTimeoutSeconds = process.env.PLAYWRIGHT_MIN_TIMEOUT_SECONDS
      ? parseInt(process.env.PLAYWRIGHT_MIN_TIMEOUT_SECONDS, 10)
      : 5;
    
    const maxTimeoutSeconds = process.env.PLAYWRIGHT_MAX_TIMEOUT_SECONDS
      ? parseInt(process.env.PLAYWRIGHT_MAX_TIMEOUT_SECONDS, 10)
      : 300;
    
    const defaultTimeoutSeconds = process.env.PLAYWRIGHT_DEFAULT_TIMEOUT_SECONDS
      ? parseInt(process.env.PLAYWRIGHT_DEFAULT_TIMEOUT_SECONDS, 10)
      : 30;
    
    const maxBrowsers = process.env.PLAYWRIGHT_MAX_BROWSERS
      ? parseInt(process.env.PLAYWRIGHT_MAX_BROWSERS, 10)
      : 5;
    
    const headless = process.env.PLAYWRIGHT_HEADLESS 
      ? process.env.PLAYWRIGHT_HEADLESS.toLowerCase() === 'true'
      : true;

    const isDevelopment = process.env.NODE_ENV === 'development';

    // Validate configuration values
    if (memoryLimitMB <= 0) {
      throw new Error('PLAYWRIGHT_MEMORY_LIMIT_MB must be positive');
    }

    if (minTimeoutSeconds < 1 || minTimeoutSeconds > maxTimeoutSeconds) {
      throw new Error('Invalid timeout configuration: min must be >= 1 and <= max');
    }

    if (maxTimeoutSeconds > 300) {
      throw new Error('PLAYWRIGHT_MAX_TIMEOUT_SECONDS cannot exceed 300');
    }

    if (defaultTimeoutSeconds < minTimeoutSeconds || defaultTimeoutSeconds > maxTimeoutSeconds) {
      throw new Error('Default timeout must be between min and max timeout values');
    }

    if (maxBrowsers < 1 || maxBrowsers > 10) {
      throw new Error('PLAYWRIGHT_MAX_BROWSERS must be between 1 and 10');
    }

    return {
      memoryLimitMB,
      minTimeoutSeconds,
      maxTimeoutSeconds,
      defaultTimeoutSeconds,
      maxBrowsers,
      headless,
      isDevelopment,
    };
  }

  public static getInstance(): PlaywrightConfigManager {
    if (!PlaywrightConfigManager.instance) {
      PlaywrightConfigManager.instance = new PlaywrightConfigManager();
    }
    return PlaywrightConfigManager.instance;
  }

  public getConfig(): PlaywrightConfig {
    return this.config;
  }

  public getMemoryLimitMB(): number {
    return this.config.memoryLimitMB;
  }

  public getMinTimeoutSeconds(): number {
    return this.config.minTimeoutSeconds;
  }

  public getMaxTimeoutSeconds(): number {
    return this.config.maxTimeoutSeconds;
  }

  public getDefaultTimeoutSeconds(): number {
    return this.config.defaultTimeoutSeconds;
  }

  public getMaxBrowsers(): number {
    return this.config.maxBrowsers;
  }

  public isHeadless(): boolean {
    return this.config.headless;
  }

  public isDevelopment(): boolean {
    return this.config.isDevelopment;
  }

  /**
   * Validates a timeout value against configured limits
   */
  public validateTimeout(timeoutSeconds: number): number {
    if (timeoutSeconds < this.config.minTimeoutSeconds) {
      return this.config.minTimeoutSeconds;
    }
    if (timeoutSeconds > this.config.maxTimeoutSeconds) {
      return this.config.maxTimeoutSeconds;
    }
    return timeoutSeconds;
  }

  /**
   * Gets timeout in milliseconds with validation
   */
  public getTimeoutMs(timeoutSeconds?: number): number {
    const validatedTimeout = timeoutSeconds 
      ? this.validateTimeout(timeoutSeconds)
      : this.config.defaultTimeoutSeconds;
    return validatedTimeout * 1000;
  }
}

export const playwrightConfig = PlaywrightConfigManager.getInstance();