import { MAX_IMAGE_DATA_URL_BYTES } from './constants';

export interface CompressedImageResult {
  dataUrl: string;
  byteLength: number;
  width: number;
  height: number;
}

/**
 * Resizes and compresses an image file to a small base64 data URL suitable
 * for storing directly inside Firebase Realtime Database only when compact.
 */
export async function compressImageToDataUrl(
  file: File,
  options: { maxDimension?: number; maxBytes?: number } = {}
): Promise<CompressedImageResult> {
  const maxDimension = options.maxDimension ?? 480;
  const maxBytes = options.maxBytes ?? MAX_IMAGE_DATA_URL_BYTES;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Original image is larger than 10 MB. Please choose a smaller file or paste an image URL.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not supported in this browser.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const qualities = [0.82, 0.72, 0.62, 0.5, 0.4];
    for (const quality of qualities) {
      const webp = canvas.toDataURL('image/webp', quality);
      if (webp.startsWith('data:image/webp;base64,') && webp.length <= maxBytes) {
        return { dataUrl: webp, byteLength: webp.length, width, height };
      }
      const jpeg = canvas.toDataURL('image/jpeg', quality);
      if (jpeg.length <= maxBytes) {
        return { dataUrl: jpeg, byteLength: jpeg.length, width, height };
      }
    }

    throw new Error(
      `Compressed image is still too large for Realtime Database (limit ${Math.round(
        maxBytes / 1000
      )} KB). Please host the image externally and paste its URL instead.`
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatBytesKB(bytes: number): string {
  return `${Math.round(bytes / 1024)} KB`;
}
