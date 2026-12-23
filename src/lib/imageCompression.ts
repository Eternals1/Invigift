/**
 * Lightweight Native Client Image Compression + iPhone Mini-JPEG Pipeline:
 * - Standard JPG / PNG / WebP photos are resized (<= 1280px) and adaptively compressed
 *   into fast-loading mini JPEGs (~80-220 KB), preserving PNG transparency when present.
 * - On iPhone / iPad / macOS (and any OS with native HEIF codec), HEIC/HEIF photos picked
 *   from Photos or Files are decoded natively by the browser engine and automatically
 *   transcoded into universal mini `.jpg` files so every visitor device can view them.
 */

const HEIC_EXT_RE = /\.(heic|heif|hif)$/i;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|avif|svg|heic|heif|hif)$/i;

const HEIC_MIME_SET = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
  'image/x-heic',
  'image/x-heif',
]);

const HEIC_BRAND_SET = new Set([
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
]);

const TARGET_MINI_JPEG_BYTES = 220 * 1024;

export function isHeicSignatureFast(file: File): boolean {
  const mime = (file.type || '').toLowerCase().trim();
  if (HEIC_MIME_SET.has(mime)) return true;
  if (HEIC_EXT_RE.test(file.name || '')) return true;
  return false;
}

export function isAcceptedImageFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase().trim();
  if (mime.startsWith('image/')) return true;
  if (IMAGE_EXT_RE.test(file.name || '')) return true;
  if (!mime && file.size > 12) return true;
  return false;
}

async function detectHeicByMagicBytes(file: File): Promise<boolean> {
  if (isHeicSignatureFast(file)) return true;
  if (typeof Blob === 'undefined' || file.size < 12) return false;
  try {
    const headerLen = Math.min(64, file.size);
    const slice = await file.slice(0, headerLen).arrayBuffer();
    const bytes = new Uint8Array(slice);
    const boxType = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    if (boxType !== 'ftyp') return false;
    const majorBrand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    if (HEIC_BRAND_SET.has(majorBrand)) return true;
    if (majorBrand === 'avif' || majorBrand === 'avis') return false;
    for (let offset = 16; offset + 4 <= bytes.length; offset += 4) {
      const compat = String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
        bytes[offset + 3]
      ).toLowerCase();
      if (HEIC_BRAND_SET.has(compat)) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function imageHasTransparency(source: HTMLImageElement | ImageBitmap): boolean {
  try {
    const sample = document.createElement('canvas');
    sample.width = 64;
    sample.height = 64;
    const sCtx = sample.getContext('2d', { willReadFrequently: true });
    if (!sCtx) return true;
    sCtx.clearRect(0, 0, 64, 64);
    sCtx.drawImage(source, 0, 0, 64, 64);
    const { data } = sCtx.getImageData(0, 0, 64, 64);
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) return true;
    }
    return false;
  } catch {
    return true;
  }
}

function toJpgFilename(originalName: string): string {
  const cleaned = (originalName || 'photo').replace(/\.[^.]+$/, '');
  return `${cleaned}.jpg`;
}

function loadViaNativeImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Native image decode failed'));
    };
    img.src = objectUrl;
  });
}

async function encodeCanvasOnce(
  source: HTMLImageElement | ImageBitmap,
  srcWidth: number,
  srcHeight: number,
  maxDimension: number,
  outputType: 'image/jpeg' | 'image/png',
  quality: number,
  fileName: string
): Promise<File> {
  let width = Math.max(1, srcWidth);
  let height = Math.max(1, srcHeight);

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.max(1, Math.round((height * maxDimension) / width));
      width = maxDimension;
    } else {
      width = Math.max(1, Math.round((width * maxDimension) / height));
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  if (outputType === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.drawImage(source, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), outputType, quality);
  });

  canvas.width = 0;
  canvas.height = 0;

  if (!blob) {
    throw new Error('Canvas encoding returned empty blob');
  }

  return new File([blob], fileName, {
    type: outputType,
    lastModified: Date.now(),
  });
}

async function encodeAdaptiveMiniJpeg(
  source: HTMLImageElement | ImageBitmap,
  srcWidth: number,
  srcHeight: number,
  maxDimension: number,
  initialQuality: number,
  fileName: string,
  targetBytes = TARGET_MINI_JPEG_BYTES
): Promise<File> {
  const attempts: Array<{ dim: number; q: number }> = [
    { dim: maxDimension, q: Math.min(0.82, initialQuality) },
    { dim: maxDimension, q: 0.7 },
    { dim: Math.min(maxDimension, 1080), q: 0.62 },
    { dim: Math.min(maxDimension, 920), q: 0.54 },
  ];

  let smallest: File | null = null;
  for (const step of attempts) {
    const candidate = await encodeCanvasOnce(
      source,
      srcWidth,
      srcHeight,
      step.dim,
      'image/jpeg',
      step.q,
      fileName
    );
    if (!smallest || candidate.size < smallest.size) {
      smallest = candidate;
    }
    if (candidate.size <= targetBytes) {
      return candidate;
    }
  }
  return smallest!;
}

async function transcodeNativeHeicToMiniJpeg(
  file: File,
  maxDimension: number,
  quality: number
): Promise<File> {
  const jpgName = toJpgFilename(file.name);

  if (typeof createImageBitmap === 'function') {
    let bmp: ImageBitmap | null = null;
    try {
      bmp = await createImageBitmap(file);
      if (bmp.width > 0 && bmp.height > 0) {
        return await encodeAdaptiveMiniJpeg(
          bmp,
          bmp.width,
          bmp.height,
          maxDimension,
          quality,
          jpgName
        );
      }
    } catch {
      // Fall through to HTMLImageElement attempt
    } finally {
      bmp?.close?.();
    }
  }

  try {
    const img = await loadViaNativeImage(file);
    return await encodeAdaptiveMiniJpeg(
      img,
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      maxDimension,
      quality,
      jpgName
    );
  } catch {
    throw new Error(
      'Format HEIC hanya didukung langsung dari iPhone/Safari. Di perangkat ini, silakan gunakan foto JPG, PNG, atau WebP.'
    );
  }
}

export async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.8
): Promise<File> {
  if (typeof window === 'undefined') {
    return file;
  }

  const isHeic = await detectHeicByMagicBytes(file);
  if (isHeic) {
    // Converts natively on iPhone/iPad/Safari into a universal mini .jpg
    return transcodeNativeHeicToMiniJpeg(file, maxDimension, quality);
  }

  const mime = (file.type || '').toLowerCase().trim();

  if (
    mime === 'image/gif' ||
    mime === 'image/svg+xml' ||
    /\.(gif|svg)$/i.test(file.name || '')
  ) {
    return file;
  }

  const isJpeg =
    mime === 'image/jpeg' || mime === 'image/jpg' || /\.(jpe?g)$/i.test(file.name || '');

  if (file.size < 180 * 1024 && (isJpeg || mime === 'image/png' || mime === 'image/webp')) {
    return file;
  }

  try {
    const img = await loadViaNativeImage(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const isPng = mime === 'image/png' || /\.png$/i.test(file.name || '');
    const keepPng = isPng && imageHasTransparency(img);

    if (keepPng) {
      const baseName = (file.name || 'photo').replace(/\.[^.]+$/, '');
      const compressedPng = await encodeCanvasOnce(
        img,
        srcW,
        srcH,
        maxDimension,
        'image/png',
        quality,
        `${baseName}.png`
      );
      return compressedPng.size < file.size ? compressedPng : file;
    }

    const miniJpg = await encodeAdaptiveMiniJpeg(
      img,
      srcW,
      srcH,
      maxDimension,
      quality,
      toJpgFilename(file.name)
    );

    if (isJpeg && miniJpg.size >= file.size) {
      return file;
    }
    return miniJpg;
  } catch {
    return file;
  }
}
