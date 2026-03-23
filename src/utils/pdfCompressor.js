import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument } from 'pdf-lib';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Compresses a PDF file.
 *
 * Strategy A (quality >= 70): Lossless re-serialization using object streams.
 *   - Modest savings (5-20%), preserves text and links.
 *
 * Strategy B (quality < 70): Lossy rasterization.
 *   - Each page is rendered to a canvas and re-encoded as JPEG.
 *   - Significant savings but the output PDF is image-only (no text selection).
 *
 * @param {File} file - The PDF file to compress
 * @param {number} quality - Compression quality 1-100
 * @param {(pct: number) => void} onProgress - Progress callback (0-100)
 * @returns {Promise<Blob>} Compressed PDF as a Blob
 */
export async function compressPdf(file, quality, onProgress) {
  const arrayBuffer = await file.arrayBuffer();

  if (quality >= 70) {
    return losslessCompress(arrayBuffer, onProgress);
  } else {
    return lossyCompress(arrayBuffer, quality, onProgress);
  }
}

async function losslessCompress(arrayBuffer, onProgress) {
  onProgress(10);
  let pdfDoc;
  try {
    pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: false });
  } catch (e) {
    if (e.message && e.message.toLowerCase().includes('encrypt')) {
      throw new Error('Encrypted PDFs are not supported.');
    }
    throw e;
  }
  onProgress(60);
  const bytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress(100);
  return new Blob([bytes], { type: 'application/pdf' });
}

async function lossyCompress(arrayBuffer, quality, onProgress) {
  // Load with PDF.js for rendering
  let pdfJsDoc;
  try {
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    pdfJsDoc = await loadingTask.promise;
  } catch (e) {
    if (e.message && (e.message.includes('encrypt') || e.message.includes('password'))) {
      throw new Error('Encrypted PDFs are not supported.');
    }
    throw e;
  }

  if (pdfJsDoc.numPages === 0) {
    throw new Error('PDF has no pages.');
  }

  const outputDoc = await PDFDocument.create();
  const scale = 1.5; // Render at 1.5× for good sharpness
  const jpegQuality = quality / 100;

  for (let i = 1; i <= pdfJsDoc.numPages; i++) {
    const page = await pdfJsDoc.getPage(i);
    const viewport = page.getViewport({ scale });

    const canvas = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
    const ctx = canvas.getContext('2d');

    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await canvasToBlob(canvas, 'image/jpeg', jpegQuality);
    if (!blob) throw new Error(`Canvas export failed on page ${i}.`);

    const imageBytes = await blob.arrayBuffer();
    const embeddedImage = await outputDoc.embedJpg(imageBytes);

    const newPage = outputDoc.addPage([viewport.width, viewport.height]);
    newPage.drawImage(embeddedImage, {
      x: 0,
      y: 0,
      width: viewport.width,
      height: viewport.height,
    });

    // Release page resources
    page.cleanup();

    onProgress(Math.round((i / pdfJsDoc.numPages) * 90));
  }

  const bytes = await outputDoc.save({ useObjectStreams: true });
  onProgress(100);
  return new Blob([bytes], { type: 'application/pdf' });
}

function createCanvas(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function canvasToBlob(canvas, type, quality) {
  if (canvas instanceof OffscreenCanvas || typeof canvas.convertToBlob === 'function') {
    return canvas.convertToBlob({ type, quality });
  }
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}
