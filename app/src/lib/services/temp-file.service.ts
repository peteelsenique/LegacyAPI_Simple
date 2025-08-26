import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as path from 'path';
import * as os from 'os';
import { TempFileMetadata } from '@/packages/shared/src/types/download.types';

export class TempFileService {
  private static instance: TempFileService;
  private tempFiles: Map<string, TempFileMetadata> = new Map();
  private cleanupInterval?: NodeJS.Timeout;
  private readonly maxTotalSize = 100 * 1024 * 1024; // 100MB total limit
  private readonly maxFileAge = 60 * 60 * 1000; // 1 hour
  private readonly maxPerExecution = 50 * 1024 * 1024; // 50MB per execution

  private constructor() {
    this.startCleanupInterval();
    this.registerProcessHandlers();
  }

  static getInstance(): TempFileService {
    if (!TempFileService.instance) {
      TempFileService.instance = new TempFileService();
    }
    return TempFileService.instance;
  }

  /**
   * Creates a temporary directory for an execution
   */
  async createTempDir(executionId: string): Promise<string> {
    const prefix = `legacy-api-${executionId}-`;
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
    return tempDir;
  }

  /**
   * Registers a temporary file for tracking
   */
  async registerTempFile(
    filePath: string, 
    executionId?: string
  ): Promise<void> {
    try {
      const stats = await fs.stat(filePath);
      
      // Check per-execution limit
      if (executionId) {
        const executionSize = this.getExecutionTotalSize(executionId);
        if (executionSize + stats.size > this.maxPerExecution) {
          throw new Error(`Execution ${executionId} exceeds temp storage limit`);
        }
      }
      
      // Check total limit
      const totalSize = this.getTotalSize();
      if (totalSize + stats.size > this.maxTotalSize) {
        // Try to clean up old files first
        await this.cleanupOldFiles();
        
        // Check again
        if (this.getTotalSize() + stats.size > this.maxTotalSize) {
          throw new Error('Total temp storage limit exceeded');
        }
      }
      
      this.tempFiles.set(filePath, {
        path: filePath,
        size: stats.size,
        createdAt: new Date(),
        executionId
      });
    } catch (error) {
      console.error(`Failed to register temp file ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * Cleans up a specific temp file
   */
  async cleanupFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
      this.tempFiles.delete(filePath);
      
      // Try to remove parent directory if empty
      const dir = path.dirname(filePath);
      if (dir.startsWith(os.tmpdir()) && dir !== os.tmpdir()) {
        await fs.rmdir(dir).catch(() => {}); // Ignore if not empty
      }
    } catch (error) {
      console.error(`Failed to cleanup temp file ${filePath}:`, error);
    }
  }

  /**
   * Cleans up all files for an execution
   */
  async cleanupExecution(executionId: string): Promise<void> {
    const files = Array.from(this.tempFiles.entries())
      .filter(([_, meta]) => meta.executionId === executionId)
      .map(([path]) => path);
    
    for (const filePath of files) {
      await this.cleanupFile(filePath);
    }
  }

  /**
   * Cleans up old files based on age
   */
  async cleanupOldFiles(): Promise<void> {
    const now = Date.now();
    const oldFiles: string[] = [];
    
    for (const [filePath, metadata] of this.tempFiles.entries()) {
      const age = now - metadata.createdAt.getTime();
      if (age > this.maxFileAge) {
        oldFiles.push(filePath);
      }
    }
    
    for (const filePath of oldFiles) {
      await this.cleanupFile(filePath);
    }
  }

  /**
   * Cleans up all tracked temp files
   */
  async cleanupAll(): Promise<void> {
    const files = Array.from(this.tempFiles.keys());
    
    for (const filePath of files) {
      await this.cleanupFile(filePath);
    }
  }

  /**
   * Gets total size of temp files for an execution
   */
  private getExecutionTotalSize(executionId: string): number {
    return Array.from(this.tempFiles.values())
      .filter(meta => meta.executionId === executionId)
      .reduce((total, meta) => total + meta.size, 0);
  }

  /**
   * Gets total size of all temp files
   */
  private getTotalSize(): number {
    return Array.from(this.tempFiles.values())
      .reduce((total, meta) => total + meta.size, 0);
  }

  /**
   * Starts periodic cleanup interval
   */
  private startCleanupInterval(): void {
    // Run cleanup every 5 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldFiles().catch(console.error);
    }, 5 * 60 * 1000);
  }

  /**
   * Registers process exit handlers for cleanup
   */
  private registerProcessHandlers(): void {
    const cleanup = () => {
      if (this.cleanupInterval) {
        clearInterval(this.cleanupInterval);
      }
      
      // Sync cleanup on exit
      const files = Array.from(this.tempFiles.keys());
      for (const filePath of files) {
        try {
          fsSync.unlinkSync(filePath);
        } catch (error) {
          // Ignore errors on exit
        }
      }
    };
    
    process.on('exit', cleanup);
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    process.on('uncaughtException', (error) => {
      console.error('Uncaught exception:', error);
      cleanup();
      process.exit(1);
    });
  }

  /**
   * Gets current temp file statistics
   */
  getStats(): {
    fileCount: number;
    totalSize: number;
    executionCounts: Record<string, number>;
  } {
    const executionCounts: Record<string, number> = {};
    
    for (const metadata of this.tempFiles.values()) {
      if (metadata.executionId) {
        executionCounts[metadata.executionId] = 
          (executionCounts[metadata.executionId] || 0) + 1;
      }
    }
    
    return {
      fileCount: this.tempFiles.size,
      totalSize: this.getTotalSize(),
      executionCounts
    };
  }

  /**
   * Shuts down the service
   */
  async shutdown(): Promise<void> {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = undefined;
    }
    
    await this.cleanupAll();
  }
}