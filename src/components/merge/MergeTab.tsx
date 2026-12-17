import React, { useState, useRef, useCallback } from 'react';
import {
  Upload,
  FileText,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Trash2,
  Download,
  Eye,
  SlidersHorizontal,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Plus,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { DocumentItem, MergeOptions, ProcessedResult } from '../../types';
import { APP_CONFIG } from '../../config/appConfig';
import {
  formatBytes,
  generateThumbnail,
  mergeDocumentsToPdf,
  validateInputFile,
  validateQueueSize,
} from '../../utils/pdfProcessor';
import { GoogleAdUnit } from '../ads/GoogleAdUnit';

interface MergeTabProps {
  onAddResultToHistory: (result: ProcessedResult) => void;
  onPreviewBlob: (blob: Blob, name: string) => void;
  onRequestDownload: (blob: Blob, name: string) => void;
  items: DocumentItem[];
  setItems: React.Dispatch<React.SetStateAction<DocumentItem[]>>;
}

export const MergeTab: React.FC<MergeTabProps> = ({
  onAddResultToHistory,
  onPreviewBlob,
  onRequestDownload,
  items,
  setItems,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, step: '' });
  const [lastResult, setLastResult] = useState<ProcessedResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Merge options
  const [options, setOptions] = useState<MergeOptions>({
    compressionLevel: 'extreme',
    pageSize: 'a4',
    orientation: 'portrait',
    margin: 12,
    grayscale: false,
    engine: APP_CONFIG.API.useCustomApi ? 'api' : 'client',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultCardRef = useRef<HTMLDivElement>(null);

  // Handle incoming files with strict file size limits validation
  const handleFiles = useCallback(async (files: FileList | File[]) => {
    setErrorMsg(null);
    const validFiles: File[] = [];

    if (items.length + files.length > APP_CONFIG.LIMITS.MAX_QUEUE_FILES) {
      setErrorMsg(`Maximum ${APP_CONFIG.LIMITS.MAX_QUEUE_FILES} files allowed in a single merge queue.`);
      return;
    }

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImg = file.type.startsWith('image/');

      if (!isPdf && !isImg) {
        continue;
      }

      // Input file size validation
      const validation = validateInputFile(file);
      if (!validation.valid) {
        setErrorMsg(validation.error || `File ${file.name} is too large.`);
        return;
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      setErrorMsg('Please select valid PDF or image files (JPG, PNG, WebP).');
      return;
    }

    // Queue total validation
    const queueValidation = validateQueueSize([...items, ...validFiles]);
    if (!queueValidation.valid) {
      setErrorMsg(queueValidation.error || 'Total queue size exceeds the browser safety limit.');
      return;
    }

    const newItems: DocumentItem[] = [];

    for (const file of validFiles) {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const thumb = await generateThumbnail(file);

      newItems.push({
        id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        file,
        name: file.name,
        size: file.size,
        type: isPdf ? 'pdf' : 'image',
        mimeType: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
        thumbnailUrl: thumb,
        status: 'ready',
      });
    }

    setItems((prev) => [...prev, ...newItems]);
  }, [items, setItems]);

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  // Reordering helpers
  const moveItem = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    setItems((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(index, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Process Merge & Compression
  const handleMerge = async () => {
    if (items.length === 0) return;
    setIsProcessing(true);
    setErrorMsg(null);
    setProgress({ percent: 5, step: 'Starting compression engine...' });

    try {
      const result = await mergeDocumentsToPdf(
        items,
        options,
        APP_CONFIG.API,
        (percent, step) => setProgress({ percent, step })
      );

      const downloadUrl = URL.createObjectURL(result.blob);
      const reduction = Math.max(
        0,
        Math.round(((result.originalSize - result.compressedSize) / result.originalSize) * 100)
      );

      const processed: ProcessedResult = {
        id: `merged_${Date.now()}`,
        filename: `merged_compressed_${Date.now()}.pdf`,
        blob: result.blob,
        downloadUrl,
        originalSizeBytes: result.originalSize,
        compressedSizeBytes: result.compressedSize,
        reductionPercentage: reduction,
        timestamp: Date.now(),
        type: 'merge',
      };

      setLastResult(processed);
      onAddResultToHistory(processed);
      setTimeout(() => {
        resultCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to merge files. Please try again.';
      setErrorMsg(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const totalRawSize = items.reduce((acc, i) => acc + i.size, 0);

  return (
    <div className="space-y-6 pb-20">
      {/* Top Banner Ad Unit */}
      <GoogleAdUnit type="top-banner" adSettings={APP_CONFIG.ADS} className="mb-2" />

      {/* Intro & Feature Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-m3-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Merge & Ultra-Compress PDF
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Combine multiple PDFs and images into a single compact document. Files are optimized directly in your browser with maximum compression.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Ultra-Shrink Engine</span>
            </span>
          </div>
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative group cursor-pointer rounded-2xl border-2 border-dashed p-6 sm:p-10 text-center transition-all bg-white dark:bg-slate-900 ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 scale-[0.99]'
            : 'border-slate-300 hover:border-indigo-400 dark:border-slate-700 dark:hover:border-indigo-500'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,image/png,image/jpeg,image/webp,image/jpg"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex flex-col items-center justify-center space-y-3">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
            <Upload className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>

          <div>
            <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Drag & drop PDFs or images here
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              or tap to browse from device gallery or storage
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1 flex-wrap justify-center">
            <span>Supports PDF, JPG, PNG, WebP</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Max {APP_CONFIG.LIMITS.MAX_FILE_SIZE_MB} MB / file
            </span>
            <span aria-hidden="true">·</span>
            <span>Up to {APP_CONFIG.LIMITS.MAX_TOTAL_QUEUE_MB} MB total</span>
          </div>
        </div>
      </div>

      {/* Error Banner with icon */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-start justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{errorMsg}</p>
          </div>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 font-bold px-1.5 shrink-0"
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Selected Items List */}
      {items.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-m3-1 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Queue ({items.length} {items.length === 1 ? 'file' : 'files'})
              </span>
              <span className="text-xs text-slate-500 font-mono">
                Total: {formatBytes(totalRawSize)}
              </span>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 dark:text-indigo-300 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add More</span>
            </button>
          </div>

          {/* Draggable/Reorderable item cards */}
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {items.map((item, index) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 hover:border-slate-300 transition-colors gap-3"
              >
                {/* Thumbnail / Icon */}
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-5 text-center text-xs font-mono font-bold text-slate-400">
                    {index + 1}
                  </span>

                  <div className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-700 overflow-hidden flex items-center justify-center shrink-0 border border-slate-300 dark:border-slate-600">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : item.type === 'pdf' ? (
                      <FileText className="w-5 h-5 text-rose-500" />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-indigo-500" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[180px] sm:max-w-xs md:max-w-md">
                      {item.name}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="uppercase font-mono font-medium">{item.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatBytes(item.size)}</span>
                    </div>
                  </div>
                </div>

                {/* Move & Remove Controls */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => moveItem(index, 'up')}
                    disabled={index === 0}
                    className="min-h-[44px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    title="Move up"
                    aria-label="Move item up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveItem(index, 'down')}
                    disabled={index === items.length - 1}
                    className="min-h-[44px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    title="Move down"
                    aria-label="Move item down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="min-h-[44px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    title="Remove item"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Compression Level Selector */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                Compression Level
              </label>
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 hover:underline cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{showAdvanced ? 'Hide Layout Options' : 'Layout Options'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setOptions((o) => ({ ...o, compressionLevel: 'extreme' }))}
                className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  options.compressionLevel === 'extreme'
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100 ring-1 ring-indigo-600'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                }`}
              >
                <p className="text-xs font-bold flex items-center justify-between">
                  <span>Extreme</span>
                  {options.compressionLevel === 'extreme' && (
                    <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                  )}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                  Smallest size (70-90% off)
                </p>
              </button>

              <button
                type="button"
                onClick={() => setOptions((o) => ({ ...o, compressionLevel: 'balanced' }))}
                className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  options.compressionLevel === 'balanced'
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100 ring-1 ring-indigo-600'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                }`}
              >
                <p className="text-xs font-bold flex items-center justify-between">
                  <span>Balanced</span>
                  {options.compressionLevel === 'balanced' && (
                    <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                  )}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                  Crisp text, low MB
                </p>
              </button>

              <button
                type="button"
                onClick={() => setOptions((o) => ({ ...o, compressionLevel: 'high' }))}
                className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  options.compressionLevel === 'high'
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100 ring-1 ring-indigo-600'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                }`}
              >
                <p className="text-xs font-bold flex items-center justify-between">
                  <span>High Quality</span>
                  {options.compressionLevel === 'high' && (
                    <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                  )}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                  High-res original photos
                </p>
              </button>
            </div>

            {/* Advanced Layout Drawer */}
            {showAdvanced && (
              <div className="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Page Format
                  </label>
                  <select
                    value={options.pageSize}
                    onChange={(e) => setOptions((o) => ({ ...o, pageSize: e.target.value as any }))}
                    className="w-full text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2"
                  >
                    <option value="a4">Standard A4</option>
                    <option value="letter">US Letter</option>
                    <option value="auto">Auto (Match Image Ratio)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Orientation
                  </label>
                  <select
                    value={options.orientation}
                    onChange={(e) => setOptions((o) => ({ ...o, orientation: e.target.value as any }))}
                    className="w-full text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2"
                  >
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                    <option value="auto">Auto Match Image</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300 py-2">
                    <input
                      type="checkbox"
                      checked={options.grayscale}
                      onChange={(e) => setOptions((o) => ({ ...o, grayscale: e.target.checked }))}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                    />
                    <span>Convert to Black & White</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Merge Trigger Button */}
          <div className="pt-2">
            <button
              onClick={handleMerge}
              disabled={isProcessing}
              className="w-full min-h-[50px] rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-m3-2 transition-transform active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>{progress.step || 'Merging and Compressing...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>
                    Merge {items.length} Files into Compressed PDF ({formatBytes(totalRawSize)})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* In-Feed Google Ad Unit */}
      <GoogleAdUnit type="in-feed" adSettings={APP_CONFIG.ADS} className="my-4" />

      {/* Result Card */}
      {lastResult && (
        <div ref={resultCardRef} className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-emerald-500/80 p-5 sm:p-6 shadow-m3-2 space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  Compressed PDF Ready!
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lastResult.filename}
                </p>
              </div>
            </div>

            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
              {lastResult.reductionPercentage}% Smaller
            </span>
          </div>

          {/* Size Reduction Breakdown */}
          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80">
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Original Size
              </span>
              <span className="text-sm sm:text-base font-bold font-mono text-slate-700 dark:text-slate-300 line-through">
                {formatBytes(lastResult.originalSizeBytes)}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Compressed Output
              </span>
              <span className="text-sm sm:text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {formatBytes(lastResult.compressedSizeBytes)}
              </span>
            </div>
          </div>

          {/* Action CTAs - Download triggers Interstitial Ad */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
            <button
              onClick={() => onRequestDownload(lastResult.blob, lastResult.filename)}
              className="w-full sm:flex-1 min-h-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-m3-1 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Merged PDF ({formatBytes(lastResult.compressedSizeBytes)})</span>
            </button>

            <button
              onClick={() => onPreviewBlob(lastResult.blob, lastResult.filename)}
              className="w-full sm:w-auto min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs sm:text-sm text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span>Preview</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
