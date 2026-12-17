import React, { useState, useRef, useCallback } from 'react';
import {
  Upload,
  FileText,
  Image as ImageIcon,
  Minimize2,
  Download,
  Eye,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Gauge,
  Sliders,
  AlertTriangle,
} from 'lucide-react';
import { ProcessedResult } from '../../types';
import { APP_CONFIG } from '../../config/appConfig';
import {
  formatBytes,
  generateThumbnail,
  compressFileToTargetThreshold,
  validateInputFile,
} from '../../utils/pdfProcessor';
import { GoogleAdUnit } from '../ads/GoogleAdUnit';

interface TargetCompressTabProps {
  onAddResultToHistory: (result: ProcessedResult) => void;
  onPreviewBlob: (blob: Blob, name: string) => void;
  onRequestDownload: (blob: Blob, name: string) => void;
}

export const TargetCompressTab: React.FC<TargetCompressTabProps> = ({
  onAddResultToHistory,
  onPreviewBlob,
  onRequestDownload,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [targetSizeKb, setTargetSizeKb] = useState<number>(200);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, step: '' });
  const [lastResult, setLastResult] = useState<ProcessedResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultCardRef = useRef<HTMLDivElement>(null);

  // Quick preset thresholds
  const presets = [
    { label: '100 KB', value: 100, desc: 'Govt Portals / ID' },
    { label: '200 KB', value: 200, desc: 'Web Forms' },
    { label: '500 KB', value: 500, desc: 'Email Safe' },
    { label: '1 MB', value: 1024, desc: 'Document Standard' },
    { label: '2 MB', value: 2048, desc: 'High Quality' },
  ];

  const handleFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    setLastResult(null);

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImg = file.type.startsWith('image/');

    if (!isPdf && !isImg) {
      setErrorMsg('Please select a valid image (JPG, PNG, WebP) or PDF file.');
      return;
    }

    // Input file size validation
    const validation = validateInputFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error || `File ${file.name} exceeds the supported size limit.`);
      return;
    }

    setSelectedFile(file);
    const thumb = await generateThumbnail(file);
    setThumbnailUrl(thumb);

    // If file is already smaller than current target, adjust preset intelligently
    const currentKb = Math.round(file.size / 1024);
    if (currentKb < targetSizeKb) {
      setTargetSizeKb(Math.max(50, Math.round(currentKb * 0.5)));
    }
  }, [targetSizeKb]);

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
      handleFile(e.dataTransfer.files[0]);
    }
  };

  // Perform target compression
  const handleCompress = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setErrorMsg(null);
    setProgress({ percent: 10, step: 'Initializing target optimizer...' });

    try {
      const result = await compressFileToTargetThreshold(
        selectedFile,
        {
          targetSizeKb,
          qualityPreset: 'auto',
          resizeScale: 1.0,
          convertFormat: 'same',
          engine: APP_CONFIG.API.useCustomApi ? 'api' : 'client',
        },
        APP_CONFIG.API,
        (percent, step) => setProgress({ percent, step })
      );

      const downloadUrl = URL.createObjectURL(result.blob);
      const reduction = Math.max(
        0,
        Math.round(((result.originalSize - result.compressedSize) / result.originalSize) * 100)
      );

      // Determine extension
      const isPdf = selectedFile.type === 'application/pdf' || selectedFile.name.toLowerCase().endsWith('.pdf');
      const baseName = selectedFile.name.replace(/\.[^/.]+$/, '');
      const ext = isPdf ? '.pdf' : '.jpg';

      const processed: ProcessedResult = {
        id: `target_comp_${Date.now()}`,
        filename: `${baseName}_under_${targetSizeKb}kb${ext}`,
        blob: result.blob,
        downloadUrl,
        originalSizeBytes: result.originalSize,
        compressedSizeBytes: result.compressedSize,
        reductionPercentage: reduction,
        timestamp: Date.now(),
        type: 'compress',
        targetThresholdKb: targetSizeKb,
      };

      setLastResult(processed);
      onAddResultToHistory(processed);
      setTimeout(() => {
        resultCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Compression failed. Please try a higher threshold.';
      setErrorMsg(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const isPdf = selectedFile?.type === 'application/pdf' || selectedFile?.name.toLowerCase().endsWith('.pdf');
  const originalSizeKb = selectedFile ? Math.round(selectedFile.size / 1024) : 0;
  const reductionGoalPercent = selectedFile
    ? Math.max(0, Math.round(((originalSizeKb - targetSizeKb) / originalSizeKb) * 100))
    : 0;

  return (
    <div className="space-y-6 pb-20">
      {/* Top Banner Ad Unit */}
      <GoogleAdUnit type="top-banner" adSettings={APP_CONFIG.ADS} className="mb-2" />

      {/* Intro Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-m3-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Target Size Compressor
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Compress any PDF or Image to stay under your exact file limit (e.g., 100 KB, 200 KB, or 500 KB) for government forms, job portals, or email attachments.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              <span>Precision Target Engine</span>
            </span>
          </div>
        </div>
      </div>

      {/* Upload Drop Zone */}
      {!selectedFile ? (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative group cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all bg-white dark:bg-slate-900 ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 scale-[0.99]'
              : 'border-slate-300 hover:border-indigo-400 dark:border-slate-700 dark:hover:border-indigo-500'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/png,image/jpeg,image/webp,image/jpg"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0]);
              }
              e.target.value = '';
            }}
          />

          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <Minimize2 className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>

            <div>
              <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Drop your PDF or Image here
              </p>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                or tap to browse file from device storage
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1 flex-wrap justify-center">
              <span>Supports JPG, PNG, WebP, PDF</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Max {APP_CONFIG.LIMITS.MAX_FILE_SIZE_MB} MB
              </span>
              <span aria-hidden="true">·</span>
              <span>Fast In-Browser Engine</span>
            </div>
          </div>
        </div>
      ) : (
        /* Selected File Card */
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-m3-1 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                {thumbnailUrl ? (
                  <img
                    src={thumbnailUrl}
                    alt={selectedFile.name}
                    className="w-full h-full object-cover"
                  />
                ) : isPdf ? (
                  <FileText className="w-6 h-6 text-rose-500" />
                ) : (
                  <ImageIcon className="w-6 h-6 text-indigo-500" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate max-w-[200px] sm:max-w-md">
                  {selectedFile.name}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">{formatBytes(selectedFile.size)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase">{isPdf ? 'PDF Document' : 'Image'}</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedFile(null);
                setThumbnailUrl(null);
                setLastResult(null);
              }}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Change File
            </button>
          </div>

          {/* User-Defined Threshold Control */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider block">
                  Target Size Threshold
                </label>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Select a common standard or enter a custom limit
                </span>
              </div>

              {/* Direct numeric input */}
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="20"
                  max="20000"
                  value={targetSizeKb}
                  onChange={(e) => setTargetSizeKb(Math.max(20, Number(e.target.value)))}
                  className="w-20 text-center font-mono font-bold text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg py-1 px-2 text-slate-900 dark:text-slate-100"
                />
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">KB</span>
              </div>
            </div>

            {/* Quick Preset Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {presets.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setTargetSizeKb(preset.value)}
                  className={`min-h-[48px] p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    targetSizeKb === preset.value
                      ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100 ring-1 ring-indigo-600'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <p className="text-xs font-bold">{preset.label}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {preset.desc}
                  </p>
                </button>
              ))}
            </div>

            {/* Granular Slider */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>50 KB</span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  Target: {targetSizeKb >= 1024 ? `${(targetSizeKb / 1024).toFixed(1)} MB` : `${targetSizeKb} KB`}
                </span>
                <span>5 MB</span>
              </div>
              <input
                type="range"
                min="50"
                max="5120"
                step="25"
                value={targetSizeKb}
                onChange={(e) => setTargetSizeKb(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg"
              />
            </div>

            {/* Target Gauge Comparison Strip */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  {originalSizeKb <= targetSizeKb ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      File is already smaller than target ({formatBytes(selectedFile.size)} ≤ {targetSizeKb} KB)
                    </span>
                  ) : (
                    <span>
                      Original: <strong className="font-mono">{formatBytes(selectedFile.size)}</strong> → Target: <strong className="font-mono">{targetSizeKb} KB</strong>
                    </span>
                  )}
                </span>
              </div>

              {originalSizeKb > targetSizeKb && (
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-full">
                  ~{reductionGoalPercent}% Reduction Target
                </span>
              )}
            </div>

            {/* Execute Compression CTA */}
            <button
              onClick={handleCompress}
              disabled={isProcessing}
              className="w-full min-h-[50px] rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-m3-2 transition-transform active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>{progress.step || 'Compressing to target threshold...'}</span>
                </>
              ) : (
                <>
                  <Minimize2 className="w-5 h-5" />
                  <span>Compress to Under {targetSizeKb} KB</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Error Message with Icon */}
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

      {/* In-Feed Google Ad Unit */}
      <GoogleAdUnit type="in-feed" adSettings={APP_CONFIG.ADS} className="my-4" />

      {/* Success Result Card */}
      {lastResult && (
        <div ref={resultCardRef} className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-emerald-500/80 p-5 sm:p-6 shadow-m3-2 space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  Compressed Under Target!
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

          {/* Size Comparison Breakdown */}
          <div className="grid grid-cols-3 gap-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-center">
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Original Size
              </span>
              <span className="text-xs sm:text-sm font-bold font-mono text-slate-700 dark:text-slate-300 line-through">
                {formatBytes(lastResult.originalSizeBytes)}
              </span>
            </div>

            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Target Limit
              </span>
              <span className="text-xs sm:text-sm font-bold font-mono text-indigo-600 dark:text-indigo-400">
                ≤ {lastResult.targetThresholdKb} KB
              </span>
            </div>

            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Result Achieved
              </span>
              <span className="text-xs sm:text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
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
              <span>Download File ({formatBytes(lastResult.compressedSizeBytes)})</span>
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
