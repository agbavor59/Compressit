/**
 * Compresses an image file using the Canvas API.
 * Supports JPEG, PNG, and WebP.
 *
 * @param {File} file - The image file to compress
 * @param {number} quality - Compression quality 1-100
 * @returns {Promise<Blob>} Compressed image as a Blob
 */
export async function compressImage(file, quality) {
  const url = URL.createObjectURL(file);

  try {
    const img = await loadImage(url);

    // For PNG: scale canvas dimensions by quality/100 (PNG is lossless; scaling is the only lever)
    const isPng = file.type === 'image/png';
    const scale = isPng ? quality / 100 : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    // PNG ignores the quality argument — only JPEG and WebP use it
    const qualityDecimal = isPng ? undefined : quality / 100;
    const blob = await canvasToBlob(canvas, file.type, qualityDecimal);

    if (!blob) throw new Error('Canvas export failed — browser returned null blob.');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.src = src;
  });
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
  // OffscreenCanvas uses convertToBlob; HTMLCanvasElement uses toBlob
  if (canvas instanceof OffscreenCanvas || typeof canvas.convertToBlob === 'function') {
    return canvas.convertToBlob({ type, quality });
  }
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}
