/**
 * Client & Background Image Transcoding + Compression Pipeline:
 * 1. Detects HEIC/HEIF files via MIME, filename extension, AND ISO-BMFF magic bytes
 *    (even when browsers/OS leave file.type empty or rename .heic -> .jpg).
 * 2. Converts HEIC/HEIF in the background to browser-universal .jpg (JPEG):
 *    - Tier 1: Native hardware decode (Safari / iOS WebKit) -> Canvas JPEG.
 *    - Tier 2: Client Web Worker transcode via dynamically loaded `heic2any`.
 *    - Tier 3: Automatic server-side Node fallback via POST /api/media/convert.
 * 3. Compresses oversized images (up to 15MB raw) cleanly into fast-loading JPG/PNG
 *    targeting <= maxDimension px.
 */

const HEIC_EXT_RE = /\.(heic|heif)$/i;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|avif|svg|heic|heif)$/i;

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

// Serializes client Web Worker HEIC decodes to prevent mobile RAM spikes when
// users upload multiple iPhone photos back-to-back in the background.
let heicWorkerQueue: Promise<unknown> = Promise.resolve();

function enqueueHeicWorkerTask<T>(task: () => Promise<T>): Promise<T> {
  const next = heicWorkerQueue.then(task, task);
  heicWorkerQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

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
  return false;
}

/**
 * Reads the first 32 bytes to detect an ISO-BMFF HEIC/HEIF container
 * (major brand or compatible brands) even if the OS omitted MIME type
 * or renamed the file extension.
 */
async function detectHeicByMagicBytes(file: File): Promise<boolean> {
  if (isHeicSignatureFast(file)) return true;
  if (typeof Blob === 'undefined' || file.size < 12) return false;
  try {
    const headerLen = Math.min(32, file.size);
    const slice = await file.slice(0, headerLen).arrayBuffer();
    const bytes = new Uint8Array(slice);
    const boxType = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    if (boxType !== 'ftyp') return false;
    const majorBrand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    if (HEIC_BRAND_SET.has(majorBrand)) return true;
    // Skip native AVIF containers, but inspect compatible brands for miaf/mp4 HEIF wrappers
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

async function encodeCanvasToFile(
  source: HTMLImageElement | ImageBitmap,
  srcWidth: number,
  srcHeight: number,
  maxDimension: number,
  outputType: 'image/jpeg' | 'image/png',
  quality: number,
  fileName: string
): Promise<File> {
  let width = srcWidth;
  let height = srcHeight;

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
    // Paint clean white backing before flattening into JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.drawImage(source, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), outputType, quality);
  });

  if (!blob) {
    throw new Error('Canvas encoding returned empty blob');
  }

  return new File([blob], fileName, {
    type: outputType,
    lastModified: Date.now(),
  });
}

async function transcodeHeicInBackground(
  file: File,
  maxDimension: number,
  quality: number
): Promise<File> {
  const jpgName = toJpgFilename(file.name);

  // Tier 1: Native OS/Browser decoder (iOS Safari / macOS Safari decodes HEIC natively)
  try {
    const img = await loadViaNativeImage(file);
    return await encodeCanvasToFile(
      img,
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      maxDimension,
      'image/jpeg',
      quality,
      jpgName
    );
  } catch {
    // Expected on Chrome/Windows/Android — proceed to Web Worker / Server pipeline
  }

  // Tier 2: Client Web Worker background conversion via dynamically loaded heic2any
  try {
    const converted = await enqueueHeicWorkerTask(async () => {
      const heic2anyMod = await import('heic2any');
      const heic2anyFn =
        heic2anyMod.default ?? (heic2anyMod as unknown as typeof heic2anyMod.default);
      return heic2anyFn({
        blob: file,
        toType: 'image/jpeg',
        quality: Math.min(0.95, Math.max(quality, 0.88)),
      });
    });
    const outBlob = Array.isArray(converted) ? converted[0] : converted;
    if (outBlob && outBlob.size > 0) {
      const jpgFile = new File([outBlob], jpgName, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });
      // Re-run Canvas resize if oversized (> maxDimension or > 450KB)
      try {
        const img = await loadViaNativeImage(jpgFile);
        return await encodeCanvasToFile(
          img,
          img.naturalWidth || img.width,
          img.naturalHeight || img.height,
          maxDimension,
          'image/jpeg',
          quality,
          jpgName
        );
      } catch {
        return jpgFile;
      }
    }
  } catch (workerErr) {
    console.warn('[ImagePipeline] Client HEIC worker fallback triggered:', workerErr);
  }

  // Tier 3: Server background conversion API fallback (/api/media/convert)
  if (file.size <= 4.3 * 1024 * 1024) {
    const fd = new FormData();
    fd.append('file', file, file.name || 'photo.heic');
    const res = await fetch('/api/media/convert', {
      method: 'POST',
      body: fd,
    });
    if (res.ok) {
      const serverBlob = await res.blob();
      if (serverBlob && serverBlob.size > 0) {
        const jpgFile = new File([serverBlob], jpgName, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        try {
          const img = await loadViaNativeImage(jpgFile);
          return await encodeCanvasToFile(
            img,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            maxDimension,
            'image/jpeg',
            quality,
            jpgName
          );
        } catch {
          return jpgFile;
        }
      }
    }
  }

  throw new Error(
    'Format foto HEIC/HEIF tidak dapat didekode oleh perangkat ini. Coba simpan sebagai JPG atau pilih foto lain.'
  );
}

export async function compressImageFile(
  file: File,
  maxDimension = 1400,
  quality = 0.84
): Promise<File> {
  if (typeof window === 'undefined') {
    return file;
  }

  const isHeic = await detectHeicByMagicBytes(file);
  if (isHeic) {
    // HEIC/HEIF MUST always be transcoded to .jpg regardless of byte size
    return transcodeHeicInBackground(file, maxDimension, quality);
  }

  if (!isAcceptedImageFile(file)) {
    return file;
  }

  // Skip animated GIFs & vector SVGs to preserve frames and crispness
  const mime = (file.type || '').toLowerCase();
  if (
    mime === 'image/gif' ||
    mime === 'image/svg+xml' ||
    /\.(gif|svg)$/i.test(file.name || '')
  ) {
    return file;
  }

  const isJpeg = mime === 'image/jpeg' || /\.(jpe?g)$/i.test(file.name || '');

  // Lightweight standard JPEG/PNG files (< 250KB) pass through instantly
  if (file.size < 250 * 1024 && (isJpeg || mime === 'image/png' || mime === 'image/webp')) {
    return file;
  }

  try {
    const img = await loadViaNativeImage(file);
    const isPng = mime === 'image/png' || /\.png$/i.test(file.name || '');
    // Preserve PNG only when transparent pixels exist; otherwise convert opaque PNG/WebP/BMP -> JPEG
    const keepPng = isPng && imageHasTransparency(img);
    const outputType: 'image/jpeg' | 'image/png' = keepPng ? 'image/png' : 'image/jpeg';
    const ext = outputType === 'image/png' ? 'png' : 'jpg';
    const baseName = (file.name || 'photo').replace(/\.[^.]+$/, '');

    const compressed = await encodeCanvasToFile(
      img,
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      maxDimension,
      outputType,
      quality,
      `${baseName}.${ext}`
    );

    // Keep smaller of the two when original format is already JPEG or transparent PNG
    if (compressed.size >= file.size && (isJpeg || keepPng)) {
      return file;
    }
    return compressed;
  } catch {
    return file;
  }
}
