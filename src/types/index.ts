export type DocumentType = 'pdf' | 'image';

export interface DocumentItem {
  id: string;
  file: File;
  name: string;
  size: number;
  type: DocumentType;
  mimeType: string;
  thumbnailUrl: string | null;
  pageCount?: number;
  status: 'ready' | 'processing' | 'done' | 'error';
  errorMessage?: string;
}

export type CompressionPreset = 'extreme' | 'balanced' | 'high';
export type PageFormat = 'auto' | 'a4' | 'letter';
export type PageOrientation = 'auto' | 'portrait' | 'landscape';

export interface MergeOptions {
  compressionLevel: CompressionPreset;
  pageSize: PageFormat;
  orientation: PageOrientation;
  margin: number; // 0, 10, 20
  grayscale: boolean;
  engine: 'client' | 'api';
  apiEndpoint?: string;
}

export interface CompressOptions {
  targetSizeKb: number;
  qualityPreset: 'auto' | 'custom';
  resizeScale: number; // 1.0, 0.8, 0.6, etc.
  convertFormat: 'same' | 'jpeg' | 'webp' | 'pdf';
  engine: 'client' | 'api';
  apiEndpoint?: string;
}

export interface ProcessedResult {
  id: string;
  filename: string;
  blob: Blob;
  downloadUrl: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  reductionPercentage: number;
  timestamp: number;
  type: 'merge' | 'compress';
  targetThresholdKb?: number;
}

export interface AdSettings {
  showAds: boolean;
  publisherId: string;
  bannerSlotId: string;
  inFeedSlotId: string;
  testMode: boolean;
}

export interface ApiSettings {
  useCustomApi: boolean;
  baseUrl: string;
  mergeEndpoint: string;
  compressEndpoint: string;
  authToken: string;
}

export type ActiveTab = 'merge' | 'compress' | 'history';

export interface DownloadRequest {
  blob: Blob;
  filename: string;
}

