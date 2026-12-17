import React, { useEffect, useState } from 'react';
import { X, Download, FileText, Image as ImageIcon } from 'lucide-react';
import { formatBytes } from '../../utils/pdfProcessor';

interface PreviewModalProps {
  blob: Blob | null;
  filename: string;
  onClose: () => void;
  onRequestDownload: (blob: Blob, name: string) => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  blob,
  filename,
  onClose,
  onRequestDownload,
}) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setObjectUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  if (!blob || !objectUrl) return null;

  const isPdf = blob.type === 'application/pdf' || filename.toLowerCase().endsWith('.pdf');

  const handleDownloadClick = () => {
    onRequestDownload(blob, filename);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-m3-3 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              {isPdf ? <FileText className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate max-w-[200px] sm:max-w-md">
                {filename}
              </h3>
              <p className="text-[11px] text-slate-500 font-mono">
                {formatBytes(blob.size)} · {blob.type || (isPdf ? 'PDF' : 'Image')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadClick}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Download</span>
            </button>

            <button
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Viewer */}
        <div className="flex-1 min-h-[350px] max-h-[70vh] bg-slate-100 dark:bg-slate-950/50 p-2 sm:p-4 overflow-auto flex items-center justify-center">
          {isPdf ? (
            <iframe
              src={objectUrl}
              title={filename}
              className="w-full h-[65vh] rounded-lg shadow-xs border border-slate-200 dark:border-slate-800 bg-white"
            />
          ) : (
            <img
              src={objectUrl}
              alt={filename}
              className="max-w-full max-h-[65vh] object-contain rounded-lg shadow-xs"
            />
          )}
        </div>
      </div>
    </div>
  );
};
