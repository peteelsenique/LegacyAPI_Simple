export interface FileDownloadResult {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  size?: number;
}

export interface DownloadProgress {
  bytesDownloaded: number;
  totalBytes?: number;
  percentage?: number;
  state: 'pending' | 'downloading' | 'completed' | 'failed';
  error?: string;
}

export interface FileDownloadOptions {
  maxSizeBytes?: number;
  timeout?: number;
  allowedMimeTypes?: string[];
}

export interface TempFileMetadata {
  path: string;
  size: number;
  createdAt: Date;
  executionId?: string;
}