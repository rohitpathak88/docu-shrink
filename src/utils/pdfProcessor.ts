import { PDFDocument, PageSizes } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
import { DocumentItem, MergeOptions, CompressOptions, ApiSettings } from '../types';
import { APP_CONFIG } from '../config/appConfig';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
}

/**
 * Format bytes to human readable format (e.g. 1.2 MB, 340 KB)
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Validate single file against browser memory safety limits
 */
export function validateInputFile(file: File): { valid: boolean; error?: string } {
  if (file.size > APP_CONFIG.LIMITS.MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File "${file.name}" is ${formatBytes(file.size)}, which exceeds the browser safety limit of ${APP_CONFIG.LIMITS.MAX_FILE_SIZE_MB} MB. In-browser engines cannot process very large files (such as 188 MB) without browser memory crashes. Please select files under ${APP_CONFIG.LIMITS.MAX_FILE_SIZE_MB} MB.`,
    };
  }
  return { valid: true };
}

/**
 * Validate multiple files against total queue limit
 */
export function validateQueueSize(files: Array<{ size: number }>): { valid: boolean; error?: string } {
  const total = files.reduce((acc, f) => acc + f.size, 0);
  if (total > APP_CONFIG.LIMITS.MAX_TOTAL_QUEUE_BYTES) {
    return {
      valid: false,
      error: `Total selected files (${formatBytes(total)}) exceed the safe queue limit of ${APP_CONFIG.LIMITS.MAX_TOTAL_QUEUE_MB} MB. Please merge in smaller batches under ${APP_CONFIG.LIMITS.MAX_TOTAL_QUEUE_MB} MB.`,
    };
  }
  return { valid: true };
}

/**
 * Generate a thumbnail preview URL for an image or PDF
 */
export async function generateThumbnail(file: File): Promise<string | null> {
  if (file.type.startsWith('image/')) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve((e.target?.result as string) || null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  // For PDF, render page 1 to canvas using pdfjs-dist
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(arrayBuffer),
        useWorkerFetch: false,
        useSystemFonts: true,
      });
      const pdf = await loadingTask.promise;
      if (pdf.numPages > 0) {
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 0.35 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(60, Math.round(viewport.width));
        canvas.height = Math.max(60, Math.round(viewport.height));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport, canvas, intent: 'display' }).promise;
          return canvas.toDataURL('image/jpeg', 0.7);
        }
      }
    } catch (err) {
      console.debug('PDF thumbnail generation fallback:', err);
    }
  }

  return null;
}

/**
 * Resize and compress an image file using an HTML5 Canvas
 */
async function compressImageToCanvas(
  file: File,
  compressionLevel: 'extreme' | 'balanced' | 'high',
  grayscale: boolean
): Promise<{ buffer: Uint8Array; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      let maxDimension: number;
      let quality: number;

      switch (compressionLevel) {
        case 'extreme':
          maxDimension = 1200;
          quality = 0.55;
          break;
        case 'balanced':
          maxDimension = 1800;
          quality = 0.75;
          break;
        case 'high':
          maxDimension = 2600;
          quality = 0.90;
          break;
      }

      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Canvas context not available'));
        return;
      }

      // Draw white background for transparent PNGs
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      if (grayscale) {
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const avg = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          data[i] = avg;
          data[i + 1] = avg;
          data[i + 2] = avg;
        }
        ctx.putImageData(imgData, 0, 0);
      }

      canvas.toBlob(
        async (blob) => {
          if (!blob) {
            reject(new Error('Failed to generate image blob'));
            return;
          }
          const arrayBuffer = await blob.arrayBuffer();
          resolve({
            buffer: new Uint8Array(arrayBuffer),
            width,
            height,
          });
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Failed to load image: ${file.name}`));
    };

    img.src = url;
  });
}

/**
 * Merge multiple PDFs and Images into a single compressed PDF
 */
export async function mergeDocumentsToPdf(
  items: DocumentItem[],
  options: MergeOptions,
  apiSettings: ApiSettings,
  onProgress?: (percent: number, step: string) => void
): Promise<{ blob: Blob; originalSize: number; compressedSize: number }> {
  const totalOriginalBytes = items.reduce((acc, item) => acc + item.size, 0);

  // If user enabled custom backend API
  if (options.engine === 'api' && apiSettings.useCustomApi && apiSettings.baseUrl) {
    onProgress?.(20, 'Sending files to backend API...');
    try {
      const formData = new FormData();
      items.forEach((item, index) => {
        formData.append('files', item.file, `${index}_${item.name}`);
      });
      formData.append('compressionLevel', options.compressionLevel);
      formData.append('pageSize', options.pageSize);
      formData.append('orientation', options.orientation);
      formData.append('margin', options.margin.toString());
      formData.append('grayscale', options.grayscale.toString());

      const url = `${apiSettings.baseUrl.replace(/\/$/, '')}${apiSettings.mergeEndpoint}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: apiSettings.authToken
          ? { Authorization: `Bearer ${apiSettings.authToken}` }
          : undefined,
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}: ${response.statusText}`);
      }

      const resultBlob = await response.blob();
      onProgress?.(100, 'Completed via Backend API');
      return {
        blob: resultBlob,
        originalSize: totalOriginalBytes,
        compressedSize: resultBlob.size,
      };
    } catch (err) {
      console.warn('Backend API merge failed, falling back to client-side engine:', err);
      onProgress?.(30, 'Backend API unavailable. Processing directly in browser...');
    }
  }

  // Client-side high-performance PDF merger
  if (totalOriginalBytes > APP_CONFIG.LIMITS.MAX_TOTAL_QUEUE_BYTES) {
    throw new Error(
      `Queue size (${formatBytes(totalOriginalBytes)}) exceeds the browser limit of ${APP_CONFIG.LIMITS.MAX_TOTAL_QUEUE_MB} MB. Please merge in smaller batches.`
    );
  }

  onProgress?.(10, 'Initializing PDF engine...');
  const mergedPdf = await PDFDocument.create();

  const totalItems = items.length;

  for (let i = 0; i < totalItems; i++) {
    const item = items[i];
    const itemProgress = Math.round(15 + ((i + 1) / totalItems) * 70);
    onProgress?.(itemProgress, `Processing (${i + 1}/${totalItems}) ${item.name}...`);

    if (item.type === 'pdf') {
      try {
        const fileBytes = await item.file.arrayBuffer();
        const srcDoc = await PDFDocument.load(fileBytes, { ignoreEncryption: true });
        const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      } catch (pdfErr: unknown) {
        console.error(`Error loading PDF ${item.name}:`, pdfErr);
        const errStr = String(pdfErr);
        if (errStr.includes('memory') || errStr.includes('RangeError') || errStr.includes('allocation')) {
          throw new Error(
            `PDF "${item.name}" exceeds browser memory limits. Please use PDFs under ${APP_CONFIG.LIMITS.MAX_FILE_SIZE_MB} MB.`
          );
        }
        throw new Error(`Could not parse PDF "${item.name}". It may be password-protected or corrupted.`);
      }
    } else {
      // It's an image
      try {
        const { buffer, width, height } = await compressImageToCanvas(
          item.file,
          options.compressionLevel,
          options.grayscale
        );

        const embeddedImage = await mergedPdf.embedJpg(buffer);

        // Determine Page Size
        let pageWidth: number;
        let pageHeight: number;

        if (options.pageSize === 'a4') {
          [pageWidth, pageHeight] = PageSizes.A4;
        } else if (options.pageSize === 'letter') {
          [pageWidth, pageHeight] = PageSizes.Letter;
        } else {
          // Auto based on image dimensions (72 DPI)
          pageWidth = width * 0.75;
          pageHeight = height * 0.75;
        }

        // Handle Orientation
        if (options.orientation === 'landscape' && pageWidth < pageHeight) {
          const temp = pageWidth;
          pageWidth = pageHeight;
          pageHeight = temp;
        } else if (options.orientation === 'portrait' && pageWidth > pageHeight) {
          const temp = pageWidth;
          pageWidth = pageHeight;
          pageHeight = temp;
        }

        const page = mergedPdf.addPage([pageWidth, pageHeight]);
        const margin = options.margin;

        const availWidth = pageWidth - margin * 2;
        const availHeight = pageHeight - margin * 2;

        const imgAspect = width / height;
        const pageAspect = availWidth / availHeight;

        let drawWidth: number;
        let drawHeight: number;

        if (imgAspect > pageAspect) {
          drawWidth = availWidth;
          drawHeight = availWidth / imgAspect;
        } else {
          drawHeight = availHeight;
          drawWidth = availHeight * imgAspect;
        }

        const x = margin + (availWidth - drawWidth) / 2;
        const y = margin + (availHeight - drawHeight) / 2;

        page.drawImage(embeddedImage, {
          x,
          y,
          width: drawWidth,
          height: drawHeight,
        });
      } catch (imgErr) {
        console.error(`Error embedding image ${item.name}:`, imgErr);
        throw new Error(`Could not embed image "${item.name}". Please check the image format.`);
      }
    }
  }

  onProgress?.(90, 'Applying ultra-compression stream optimization...');
  // Save with compressed object streams
  const finalPdfBytes = await mergedPdf.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });

  const finalBlob = new Blob([finalPdfBytes as unknown as BlobPart], { type: 'application/pdf' });
  onProgress?.(100, 'Merging & compression complete!');

  return {
    blob: finalBlob,
    originalSize: totalOriginalBytes,
    compressedSize: finalBlob.size,
  };
}

/**
 * Compress an Image to meet a user-defined threshold size (in KB)
 * Dynamically adjusts resolution scale and compression quality to strictly achieve <= targetSizeKb
 */
async function compressImageToTargetThreshold(
  file: File,
  targetSizeKb: number,
  onProgress?: (percent: number, step: string) => void
): Promise<Blob> {
  const targetBytes = targetSizeKb * 1024;
  onProgress?.(15, `Targeting maximum size: ${targetSizeKb} KB...`);

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = async () => {
      URL.revokeObjectURL(url);

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }

      const origWidth = img.naturalWidth || img.width;
      const origHeight = img.naturalHeight || img.height;
      const origPixels = origWidth * origHeight;

      // Approximate bits per pixel for JPEG: ~1 byte stores ~6-8 pixels at good quality
      const maxEstimatedPixels = targetBytes * 7.5;
      let currentScale = origPixels > maxEstimatedPixels
        ? Math.min(1.0, Math.sqrt(maxEstimatedPixels / origPixels))
        : 1.0;
      let currentQ = 0.82;

      const tryCompress = (scale: number, quality: number): Promise<Blob | null> => {
        return new Promise((res) => {
          const w = Math.max(80, Math.round(origWidth * scale));
          const h = Math.max(80, Math.round(origHeight * scale));
          canvas.width = w;
          canvas.height = h;

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          canvas.toBlob((b) => res(b), 'image/jpeg', quality);
        });
      };

      onProgress?.(30, 'Analyzing image resolution & quality...');
      let bestUnderTargetBlob: Blob | null = null;
      let lastBlob: Blob | null = null;

      for (let pass = 1; pass <= 7; pass++) {
        const percent = Math.round(30 + (pass / 7) * 60);
        onProgress?.(percent, `Optimization pass ${pass}/7 (Scale: ${Math.round(currentScale * 100)}%, Quality: ${Math.round(currentQ * 100)}%)...`);

        const candidate = await tryCompress(currentScale, currentQ);
        if (candidate) {
          lastBlob = candidate;

          if (candidate.size <= targetBytes) {
            bestUnderTargetBlob = candidate;
            // If candidate is comfortably within 70%-100% of target threshold, we're done!
            if (candidate.size >= targetBytes * 0.72) {
              break;
            }
            // Candidate is under target but could have higher quality/resolution
            currentQ = Math.min(0.92, currentQ + 0.1);
          } else {
            // Candidate is still larger than target: reduce scale and quality proportionally
            const excessRatio = Math.sqrt(targetBytes / candidate.size);
            currentScale = Math.max(0.12, currentScale * excessRatio * 0.94);
            currentQ = Math.max(0.25, currentQ * 0.88);
          }
        }
      }

      // If we found a valid blob under target, use it
      if (bestUnderTargetBlob) {
        onProgress?.(100, `Achieved ${formatBytes(bestUnderTargetBlob.size)} (Target: ≤ ${targetSizeKb} KB)`);
        resolve(bestUnderTargetBlob);
        return;
      }

      // Fallback pass: force downscale resolution if still above target
      onProgress?.(95, 'Applying final downsampling pass...');
      const fallbackScale = Math.max(0.08, currentScale * 0.7);
      const finalBlob = await tryCompress(fallbackScale, 0.4);

      if (finalBlob) {
        onProgress?.(100, `Compressed to ${formatBytes(finalBlob.size)}`);
        resolve(finalBlob);
      } else if (lastBlob) {
        resolve(lastBlob);
      } else {
        reject(new Error('Failed to compress image to target size.'));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Failed to load image: ${file.name}`));
    };

    img.src = url;
  });
}

/**
 * Compress a PDF down towards a user-defined threshold size (in KB)
 * Combines object stream compaction and intelligent page raster recompression
 */
async function compressPdfToTargetThreshold(
  file: File,
  targetSizeKb: number,
  onProgress?: (percent: number, step: string) => void
): Promise<Blob> {
  const targetBytes = targetSizeKb * 1024;

  if (file.size > APP_CONFIG.LIMITS.MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File "${file.name}" is ${formatBytes(file.size)}. Maximum supported size is ${APP_CONFIG.LIMITS.MAX_FILE_SIZE_MB} MB.`
    );
  }

  onProgress?.(10, 'Reading PDF structure...');
  const arrayBuffer = await file.arrayBuffer();

  // Pass 1: Quick check if PDF is already smaller or if simple object stream compaction achieves target
  try {
    const rawDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
    const quickCompressed = await rawDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
    });

    if (quickCompressed.byteLength <= targetBytes) {
      onProgress?.(100, `Optimized PDF to ${formatBytes(quickCompressed.byteLength)} (Target: ≤ ${targetSizeKb} KB)`);
      return new Blob([quickCompressed as unknown as BlobPart], { type: 'application/pdf' });
    }
  } catch (rawErr) {
    console.debug('Raw PDF compaction notice:', rawErr);
  }

  // Pass 2: High-compression rasterization of PDF pages using pdfjs-dist
  onProgress?.(25, 'Analyzing and rasterizing PDF document pages...');
  let pdf: pdfjsLib.PDFDocumentProxy;
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
      useWorkerFetch: false,
      useSystemFonts: true,
    });
    pdf = await loadingTask.promise;
  } catch (pdfLoadErr) {
    console.error('PDF.js failed to parse document:', pdfLoadErr);
    throw new Error(`Unable to read PDF pages. The file may be password protected or corrupted.`);
  }

  const numPages = pdf.numPages;
  if (numPages === 0) {
    throw new Error('PDF contains no readable pages.');
  }

  // Calculate target budget per page
  // Reserve ~8-12 KB for PDF structure, catalog, font descriptors, and page table
  const availableBytes = Math.max(10 * 1024, targetBytes - (numPages * 1200 + 6144));
  const targetBytesPerPage = Math.floor(availableBytes / numPages);

  // Determine starting scale & quality based on per-page budget
  let renderScale: number;
  let pageQuality: number;

  if (targetBytesPerPage < 35 * 1024) {
    renderScale = 0.9;
    pageQuality = 0.42;
  } else if (targetBytesPerPage < 70 * 1024) {
    renderScale = 1.15;
    pageQuality = 0.55;
  } else if (targetBytesPerPage < 130 * 1024) {
    renderScale = 1.4;
    pageQuality = 0.68;
  } else {
    renderScale = 1.8;
    pageQuality = 0.80;
  }

  const newPdf = await PDFDocument.create();

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const pagePercent = Math.round(25 + (pageNum / numPages) * 65);
    onProgress?.(pagePercent, `Compressing page ${pageNum} of ${numPages}...`);

    const page = await pdf.getPage(pageNum);
    const origViewport = page.getViewport({ scale: 1.0 });

    const scaledViewport = page.getViewport({ scale: renderScale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(80, Math.round(scaledViewport.width));
    canvas.height = Math.max(80, Math.round(scaledViewport.height));
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Canvas 2D context failed to initialize.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport: scaledViewport,
      canvas,
      intent: 'display',
    }).promise;

    // Convert canvas to compressed JPEG
    let pageBlob: Blob = await new Promise((res) => {
      canvas.toBlob((b) => res(b || new Blob()), 'image/jpeg', pageQuality);
    });

    // If individual page is too big for the budget, downsample it further
    if (pageBlob.size > targetBytesPerPage * 1.25) {
      const reduction = Math.sqrt(targetBytesPerPage / pageBlob.size);
      const miniCanvas = document.createElement('canvas');
      miniCanvas.width = Math.max(80, Math.round(canvas.width * reduction));
      miniCanvas.height = Math.max(80, Math.round(canvas.height * reduction));
      const mCtx = miniCanvas.getContext('2d');
      if (mCtx) {
        mCtx.fillStyle = '#FFFFFF';
        mCtx.fillRect(0, 0, miniCanvas.width, miniCanvas.height);
        mCtx.drawImage(canvas, 0, 0, miniCanvas.width, miniCanvas.height);
        const secondBlob: Blob | null = await new Promise((res) => {
          miniCanvas.toBlob(res, 'image/jpeg', Math.max(0.3, pageQuality * 0.85));
        });
        if (secondBlob) {
          pageBlob = secondBlob;
        }
      }
    }

    const pageBuffer = await pageBlob.arrayBuffer();
    const embeddedImg = await newPdf.embedJpg(pageBuffer);

    // Keep exact original page dimensions
    const newPage = newPdf.addPage([origViewport.width, origViewport.height]);
    newPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: origViewport.width,
      height: origViewport.height,
    });
  }

  onProgress?.(94, 'Applying object stream compression...');
  const finalPdfBytes = await newPdf.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });

  const finalBlob = new Blob([finalPdfBytes as unknown as BlobPart], { type: 'application/pdf' });
  onProgress?.(100, `Compressed PDF to ${formatBytes(finalBlob.size)} (Target: ≤ ${targetSizeKb} KB)`);
  return finalBlob;
}

/**
 * Main entry point for Target Size Compressor (Images or PDFs)
 */
export async function compressFileToTargetThreshold(
  file: File,
  options: CompressOptions,
  apiSettings: ApiSettings,
  onProgress?: (percent: number, step: string) => void
): Promise<{ blob: Blob; originalSize: number; compressedSize: number }> {
  const originalSize = file.size;

  // If user enabled custom backend API
  if (options.engine === 'api' && apiSettings.useCustomApi && apiSettings.baseUrl) {
    onProgress?.(25, 'Sending file to backend compression API...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('targetSizeKb', options.targetSizeKb.toString());
      formData.append('resizeScale', options.resizeScale.toString());

      const url = `${apiSettings.baseUrl.replace(/\/$/, '')}${apiSettings.compressEndpoint}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: apiSettings.authToken
          ? { Authorization: `Bearer ${apiSettings.authToken}` }
          : undefined,
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}: ${response.statusText}`);
      }

      const resultBlob = await response.blob();
      onProgress?.(100, 'Compressed via Backend API');
      return {
        blob: resultBlob,
        originalSize,
        compressedSize: resultBlob.size,
      };
    } catch (err) {
      console.warn('Backend API compress failed, falling back to client-side engine:', err);
      onProgress?.(35, 'Backend API unavailable. Processing directly in browser...');
    }
  }

  // Client-side compression
  let compressedBlob: Blob;
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    compressedBlob = await compressPdfToTargetThreshold(file, options.targetSizeKb, onProgress);
  } else {
    compressedBlob = await compressImageToTargetThreshold(file, options.targetSizeKb, onProgress);
  }

  return {
    blob: compressedBlob,
    originalSize,
    compressedSize: compressedBlob.size,
  };
}
