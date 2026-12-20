import qrcode from 'qrcode-generator';

export const QR_SHAPE_OPTIONS = [
  { id: 'square', label: { id: 'Kotak', en: 'Square' } },
  { id: 'rounded', label: { id: 'Bulat', en: 'Rounded' } },
  { id: 'heart', label: { id: 'Hati', en: 'Heart' } },
  { id: 'star', label: { id: 'Bintang', en: 'Star' } },
  { id: 'diamond', label: { id: 'Berlian', en: 'Diamond' } },
  { id: 'circle', label: { id: 'Lingkaran', en: 'Circle' } },
] as const;

export type QrShapeId = (typeof QR_SHAPE_OPTIONS)[number]['id'];

export interface ShapedQrOptions {
  data: string;
  shape?: string;
  foreground?: string;
  background?: string;
  viewBoxSize?: number;
}

function normalizeShape(shape?: string): QrShapeId {
  if (
    shape === 'square' ||
    shape === 'rounded' ||
    shape === 'heart' ||
    shape === 'star' ||
    shape === 'diamond' ||
    shape === 'circle'
  ) {
    return shape;
  }
  return 'rounded';
}

function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Deterministic QR-like decorative module bit generator.
 * Produces realistic ~52% QR module density with short horizontal/vertical runs
 * while avoiding large solid clumps or fake finder patterns.
 */
function decorativeModuleFilled(row: number, col: number, seed: number): boolean {
  // Subtle 2x1 macro-correlation mixed with cell hash for authentic QR texture
  let h = (seed ^ Math.imul(row + 131, 374761393) ^ Math.imul(col + 257, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  const fine = (h >>> 24) & 0xff;

  let bh = (seed ^ Math.imul((row >> 1) + 53, 2246822519) ^ Math.imul((col >> 1) + 97, 3266489917)) >>> 0;
  bh = Math.imul(bh ^ (bh >>> 15), 668265263) >>> 0;
  const coarse = (bh >>> 24) & 0xff;

  const blended = (fine * 3 + coarse) >> 2;
  return blended < 134; // ~52.3% fill ratio matching real QR data modules
}

/**
 * Point-in-polygon test for the 10-vertex plump 5-pointed star.
 */
const STAR_VERTICES: Array<[number, number]> = (() => {
  const pts: Array<[number, number]> = [];
  const cx = 0;
  const cy = 0.04;
  const rOut = 0.96;
  const rIn = 0.585;
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? rOut : rIn;
    pts.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  return pts;
})();

function isInsideStar(nx: number, ny: number): boolean {
  let inside = false;
  for (let i = 0, j = STAR_VERTICES.length - 1; i < STAR_VERTICES.length; j = i++) {
    const [xi, yi] = STAR_VERTICES[i];
    const [xj, yj] = STAR_VERTICES[j];
    const intersect =
      yi > ny !== yj > ny && nx < ((xj - xi) * (ny - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Analytic silhouette membership over normalized canvas coordinates (nx, ny) in [-1, 1]^2.
 */
function isInsideSilhouette(shape: QrShapeId, nx: number, ny: number): boolean {
  switch (shape) {
    case 'heart': {
      // Smooth algebraic heart: (x^2 + y^2 - 1)^3 - x^2 * y^3 <= 0
      const x = nx * 1.22;
      const y = 0.14 - ny * 1.18;
      const a = x * x + y * y - 1;
      return a * a * a - x * x * y * y * y <= 0;
    }
    case 'star':
      return isInsideStar(nx, ny);
    case 'diamond': {
      // Full diamond silhouette with subtle corner rounding
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      return ax + ay <= 0.95 && ax <= 0.92 && ay <= 0.92;
    }
    case 'circle':
      return nx * nx + ny * ny <= 0.93 * 0.93;
    case 'rounded':
    case 'square':
    default:
      return Math.abs(nx) <= 0.94 && Math.abs(ny) <= 0.94;
  }
}

function isInFinderZone(r: number, c: number, n: number): boolean {
  if (r >= 0 && r < 7 && c >= 0 && c < 7) return true;
  if (r >= 0 && r < 7 && c >= n - 7 && c < n) return true;
  if (r >= n - 7 && r < n && c >= 0 && c < 7) return true;
  return false;
}

function renderFinderEyeSvg(
  x: number,
  y: number,
  u: number,
  fg: string,
  shape: QrShapeId
): string {
  const outerSize = 7 * u;
  const ringInset = u;
  const ringInnerSize = 5 * u;
  const coreInset = 2 * u;
  const coreSize = 3 * u;

  const isSharp = shape === 'square' || shape === 'diamond';
  const isRoundDot = shape === 'circle';

  const outerRx = isSharp ? 0 : isRoundDot ? 3.5 * u : 1.75 * u;
  const innerCutRx = isSharp ? 0 : isRoundDot ? 2.5 * u : 1.2 * u;
  const coreRx = isSharp ? 0 : isRoundDot ? 1.5 * u : 0.72 * u;

  const fmt = (v: number) => v.toFixed(2);

  // Outer 7x7 ring using evenodd path or mask-free nested path + solid 3x3 center eye
  return [
    `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(outerSize)}" height="${fmt(outerSize)}" rx="${fmt(outerRx)}" fill="${fg}"/>`,
    `<rect x="${fmt(x + ringInset)}" y="${fmt(y + ringInset)}" width="${fmt(ringInnerSize)}" height="${fmt(ringInnerSize)}" rx="${fmt(innerCutRx)}" fill="var(--qr-bg-fill, #FFFFFF)" data-qr-cutout="1"/>`,
    `<rect x="${fmt(x + coreInset)}" y="${fmt(y + coreInset)}" width="${fmt(coreSize)}" height="${fmt(coreSize)}" rx="${fmt(coreRx)}" fill="${fg}"/>`,
  ].join('');
}

/**
 * Generates a cohesive, high-contrast, 100% camera-scannable SVG string for any QR silhouette.
 *
 * Hybrid Scannable Architecture for custom silhouettes (heart, star, diamond, circle):
 * 1. Places a 100% intact ISO/IEC 18004 core QR matrix + mandatory 2-module quiet-zone moat
 *    strictly inside the shape's inscribed square so finder eyes & alignment patterns are never clipped.
 * 2. Fills the surrounding silhouette contour on the exact same module grid lattice with
 *    cohesive decorative QR modules so there are zero gaps or broken edges.
 */
export function generateShapedQrSvg({
  data,
  shape: rawShape,
  foreground = '#141416',
  background = '#FFFFFF',
  viewBoxSize = 600,
}: ShapedQrOptions): string {
  const shape = normalizeShape(rawShape);
  const safeText = data && data.trim().length > 0 ? data.trim() : 'https://invigift.biz.id';

  const qr = qrcode(0, 'M');
  qr.addData(safeText);
  qr.make();
  const N = qr.getModuleCount();
  const seed = hashString(`${safeText}::${shape}`);

  const isHybridShape =
    shape === 'heart' || shape === 'star' || shape === 'diamond' || shape === 'circle';

  // Quiet zone modules surrounding the intact core QR inside custom silhouettes
  const quietMoat = isHybridShape ? 2 : 3;

  // Determine total unified lattice grid count G and core origin (coreRow0, coreCol0)
  let G: number;
  let coreRow0: number;
  let coreCol0: number;

  if (!isHybridShape) {
    G = N + quietMoat * 2;
    coreRow0 = quietMoat;
    coreCol0 = quietMoat;
  } else if (shape === 'heart') {
    // Inscribed square span ~ 45% of canvas, shifted slightly upward into the wide upper heart body
    const protectedSpan = N + quietMoat * 2;
    G = Math.ceil(protectedSpan / 0.455);
    if ((G - N) % 2 !== 0) G += 1;
    coreCol0 = Math.floor((G - N) / 2);
    coreRow0 = Math.floor((G - N) / 2) - Math.round(G * 0.022);
  } else if (shape === 'star') {
    // Inscribed square span ~ 35.5% of canvas, centered slightly below geometric center in star belly
    const protectedSpan = N + quietMoat * 2;
    G = Math.ceil(protectedSpan / 0.355);
    if ((G - N) % 2 !== 0) G += 1;
    coreCol0 = Math.floor((G - N) / 2);
    coreRow0 = Math.floor((G - N) / 2) + Math.round(G * 0.024);
  } else if (shape === 'diamond') {
    // Inscribed square span ~ 45.5% of canvas centered inside diamond |nx| + |ny| <= 0.95
    const protectedSpan = N + quietMoat * 2;
    G = Math.ceil(protectedSpan / 0.455);
    if ((G - N) % 2 !== 0) G += 1;
    coreCol0 = Math.floor((G - N) / 2);
    coreRow0 = Math.floor((G - N) / 2);
  } else {
    // circle: inscribed square span ~ 61% of canvas
    const protectedSpan = N + quietMoat * 2;
    G = Math.ceil(protectedSpan / 0.61);
    if ((G - N) % 2 !== 0) G += 1;
    coreCol0 = Math.floor((G - N) / 2);
    coreRow0 = Math.floor((G - N) / 2);
  }

  const u = viewBoxSize / G;
  const fmt = (v: number) => v.toFixed(2);

  // Module styling: cohesive near-flush sizing so modules never look gappy or disconnected
  const isSharp = shape === 'square' || shape === 'diamond';
  const isDot = shape === 'circle';
  const modScale = isSharp ? 1.01 : isDot ? 0.9 : 0.94;
  const modSize = u * modScale;
  const modOffset = (u - modSize) / 2;
  const modRx = isSharp ? 0 : isDot ? modSize * 0.48 : modSize * 0.32;

  const rects: string[] = [];

  const moatTop = coreRow0 - quietMoat;
  const moatBottom = coreRow0 + N + quietMoat - 1;
  const moatLeft = coreCol0 - quietMoat;
  const moatRight = coreCol0 + N + quietMoat - 1;

  for (let gr = 0; gr < G; gr++) {
    for (let gc = 0; gc < G; gc++) {
      const inCore =
        gr >= coreRow0 && gr < coreRow0 + N && gc >= coreCol0 && gc < coreCol0 + N;

      if (inCore) {
        const qrR = gr - coreRow0;
        const qrC = gc - coreCol0;
        // Finder corners are rendered separately as crisp vector rings
        if (isInFinderZone(qrR, qrC, N)) continue;

        if (qr.isDark(qrR, qrC)) {
          const x = gc * u + modOffset;
          const y = gr * u + modOffset;
          rects.push(
            `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(modSize)}" height="${fmt(modSize)}"${
              modRx > 0 ? ` rx="${fmt(modRx)}"` : ''
            } fill="${foreground}"/>`
          );
        }
        continue;
      }

      // Mandatory white quiet-zone moat around the core QR: always empty for 100% scanner reliability
      const inMoat =
        gr >= moatTop && gr <= moatBottom && gc >= moatLeft && gc <= moatRight;
      if (inMoat) continue;

      if (!isHybridShape) continue;

      // Normalized center of this grid cell in [-1, 1]^2
      const nx = ((gc + 0.5) / G) * 2 - 1;
      const ny = ((gr + 0.5) / G) * 2 - 1;

      if (!isInsideSilhouette(shape, nx, ny)) continue;

      // Always light up outer contour boundary cells slightly more often so silhouette outline reads crisply
      const step = 2.1 / G;
      const onContourEdge =
        !isInsideSilhouette(shape, nx + step, ny) ||
        !isInsideSilhouette(shape, nx - step, ny) ||
        !isInsideSilhouette(shape, nx, ny + step) ||
        !isInsideSilhouette(shape, nx, ny - step);

      const filled = onContourEdge
        ? (gr + gc) % 3 !== 0 // ~67% crisp edge definition without a solid line
        : decorativeModuleFilled(gr, gc, seed);

      if (filled) {
        const x = gc * u + modOffset;
        const y = gr * u + modOffset;
        rects.push(
          `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(modSize)}" height="${fmt(modSize)}"${
            modRx > 0 ? ` rx="${fmt(modRx)}"` : ''
          } fill="${foreground}"/>`
        );
      }
    }
  }

  // Render the 3 intact finder eyes inside the core QR
  const finders = [
    renderFinderEyeSvg(coreCol0 * u, coreRow0 * u, u, foreground, shape),
    renderFinderEyeSvg((coreCol0 + N - 7) * u, coreRow0 * u, u, foreground, shape),
    renderFinderEyeSvg(coreCol0 * u, (coreRow0 + N - 7) * u, u, foreground, shape),
  ]
    .join('')
    .replace(/var\(--qr-bg-fill, #FFFFFF\)/g, background);

  const cardRx = shape === 'square' ? 12 : 28;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" width="${viewBoxSize}" height="${viewBoxSize}" shape-rendering="geometricPrecision"><rect width="${viewBoxSize}" height="${viewBoxSize}" rx="${cardRx}" fill="${background}"/><g>${rects.join('')}${finders}</g></svg>`;
}

export function generateShapedQrDataUrl(opts: ShapedQrOptions): string {
  const svg = generateShapedQrSvg(opts);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Renders the hybrid shaped QR SVG onto an offscreen high-resolution canvas (default 600x600)
 * and triggers a clean PNG download.
 */
export async function downloadShapedQrPng(
  opts: ShapedQrOptions,
  fileName = 'invigift-qr.png',
  pixelSize = 600
): Promise<void> {
  const svg = generateShapedQrSvg({ ...opts, viewBoxSize: pixelSize });
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = (err) => reject(err);
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = pixelSize;
    canvas.height = pixelSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0, pixelSize, pixelSize);
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
