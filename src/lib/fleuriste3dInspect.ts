/**
 * True Volumetric 3D Bouquet Renderer for La Petite Fleuriste (Page 0 Object Inspect).
 * Renders real 3D curved surface meshes (spiral florist wrapping cone, inner vellum tissue,
 * 360-degree wrapped satin ribbon & 3D bow loops, Fibonacci 3D cupped peony/rose petals,
 * arched 3D sage leaves, and a solid 6-faced 3D tucked envelope) with painterly Half-Lambert
 * gouache subsurface shading — ZERO flat 2D stacked card artifacts from any viewing angle!
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Poly3D {
  verts: Vec3[];
  baseRgb: [number, number, number];
  doubleSided?: boolean;
  shininess?: number;
  tag?: 'envelope' | 'seal' | 'ribbon' | 'petal' | 'paper' | 'leaf';
}

export interface EnvelopeHitProjection {
  isFacingCamera: boolean;
  facingScore: number;
  screenX: number;
  screenY: number;
  hitRadius: number;
}

const sub3 = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add3 = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const scale3 = (a: Vec3, s: number): Vec3 => ({ x: a.x * s, y: a.y * s, z: a.z * s });
const cross3 = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const dot3 = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const norm3 = (a: Vec3): Vec3 => {
  const len = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / len, y: a.y / len, z: a.z / len };
};

function rotateEuler(v: Vec3, rxRad: number, ryRad: number): Vec3 {
  // Rotate around Y first (turntable spin), then tilt around X (camera elevation)
  const cy = Math.cos(ryRad);
  const sy = Math.sin(ryRad);
  const x1 = v.x * cy + v.z * sy;
  const y1 = v.y;
  const z1 = -v.x * sy + v.z * cy;

  const cx = Math.cos(rxRad);
  const sx = Math.sin(rxRad);
  return {
    x: x1,
    y: y1 * cx - z1 * sx,
    z: y1 * sx + z1 * cx,
  };
}

function orientLocalFrame(local: Vec3, center: Vec3, axisDir: Vec3): Vec3 {
  const up = norm3(axisDir);
  const ref: Vec3 = Math.abs(up.y) > 0.92 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const right = norm3(cross3(ref, up));
  const fwd = norm3(cross3(up, right));
  return {
    x: center.x + right.x * local.x + up.x * local.y + fwd.x * local.z,
    y: center.y + right.y * local.x + up.y * local.y + fwd.y * local.z,
    z: center.z + right.z * local.x + up.z * local.y + fwd.z * local.z,
  };
}

function lerpColor(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k),
  ];
}

/**
 * Adds a lush 3D multi-petal rose / peony flower cup oriented along `axisDir`.
 * Uses Fibonacci golden-angle phyllotaxis with 3D curved cupped shells so every flower
 * has authentic depth and roundness from left, right, front, back, and top!
 */
function addFlower3D(
  polys: Poly3D[],
  center: Vec3,
  axisDir: Vec3,
  radius: number,
  coreColor: [number, number, number],
  outerColor: [number, number, number],
  petalCount = 26
) {
  const goldenAngle = 2.39996323; // 137.508 deg

  for (let i = 0; i < petalCount; i += 1) {
    const t = i / Math.max(1, petalCount - 1); // 0 = inner bud core, 1 = outer ruffled petals
    const theta = i * goldenAngle;
    const baseR = 2.5 + t * radius * 0.42;
    const petalLen = radius * (0.38 + t * 0.52);
    const petalHalfW = radius * (0.18 + t * 0.24);
    // Inner petals cup steeply upward; outer petals open wide & gracefully recurve
    const tiltOut = 0.22 + t * 0.98;
    const cupCurve = 0.28 * (1 - t * 0.45);

    const col = lerpColor(coreColor, outerColor, Math.pow(t, 0.82));

    const radialX = Math.cos(theta);
    const radialZ = Math.sin(theta);
    const tangX = -radialZ;
    const tangZ = radialX;

    const makePt = (along: number, side: number): Vec3 => {
      // Curved 3D cupped shell profile
      const outDist = baseR + Math.sin(along * 1.35) * petalLen * tiltOut;
      const heightY =
        (1 - t) * 4 +
        Math.cos(along * 1.15) * petalLen * (0.85 - t * 0.52) -
        (side * side) * radius * cupCurve;
      const widthScale = Math.sin(Math.min(1, along * 1.15) * Math.PI * 0.88 + 0.18);
      const w = side * petalHalfW * widthScale;

      const lx = radialX * outDist + tangX * w;
      const lz = radialZ * outDist + tangZ * w;
      return orientLocalFrame({ x: lx, y: heightY, z: lz }, center, axisDir);
    };

    // 2 longitudinal segments x 2 width strips per petal for smooth 3D curvature
    const sSteps = [0, 0.52, 1.0];
    for (let si = 0; si < sSteps.length - 1; si += 1) {
      const a0 = sSteps[si];
      const a1 = sSteps[si + 1];
      const pL0 = makePt(a0, -1);
      const pC0 = makePt(a0, 0);
      const pR0 = makePt(a0, 1);
      const pL1 = makePt(a1, -1);
      const pC1 = makePt(a1, 0);
      const pR1 = makePt(a1, 1);

      const segTint = lerpColor(col, [255, 246, 249], a1 * 0.22);
      polys.push({
        verts: [pL0, pC0, pC1, pL1],
        baseRgb: segTint,
        doubleSided: true,
        tag: 'petal',
      });
      polys.push({
        verts: [pC0, pR0, pR1, pC1],
        baseRgb: segTint,
        doubleSided: true,
        tag: 'petal',
      });
    }
  }
}

/**
 * Adds an arched 3D botanical leaf emerging from the bouquet collar.
 */
function addLeaf3D(polys: Poly3D[], base: Vec3, dir: Vec3, length: number, width: number) {
  const leafDark: [number, number, number] = [104, 134, 102];
  const leafLight: [number, number, number] = [148, 174, 142];
  const steps = 3;
  for (let i = 0; i < steps; i += 1) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const w0 = Math.sin(t0 * Math.PI + 0.15) * width;
    const w1 = Math.sin(t1 * Math.PI + 0.12) * width;
    const drop0 = -t0 * t0 * length * 0.36;
    const drop1 = -t1 * t1 * length * 0.36;

    const c0 = orientLocalFrame({ x: 0, y: t0 * length, z: drop0 }, base, dir);
    const l0 = orientLocalFrame({ x: -w0, y: t0 * length, z: drop0 - w0 * 0.22 }, base, dir);
    const r0 = orientLocalFrame({ x: w0, y: t0 * length, z: drop0 - w0 * 0.22 }, base, dir);

    const c1 = orientLocalFrame({ x: 0, y: t1 * length, z: drop1 }, base, dir);
    const l1 = orientLocalFrame({ x: -w1, y: t1 * length, z: drop1 - w1 * 0.22 }, base, dir);
    const r1 = orientLocalFrame({ x: w1, y: t1 * length, z: drop1 - w1 * 0.22 }, base, dir);

    const col = lerpColor(leafDark, leafLight, t1 * 0.7);
    polys.push({ verts: [l0, c0, c1, l1], baseRgb: col, doubleSided: true, tag: 'leaf' });
    polys.push({ verts: [c0, r0, r1, c1], baseRgb: col, doubleSided: true, tag: 'leaf' });
  }
}

/**
 * Adds a solid 6-faced 3D extruded envelope with raised 3D crossed satin ribbons and a 3D wax seal,
 * nestled physically inside the back-left/back fold of the bouquet cone!
 */
function addTuckedEnvelope3D(polys: Poly3D[]): { center: Vec3; outwardNormal: Vec3 } {
  // Nestled in the upper-back fold of the bouquet so rotating either left or right reveals it!
  const envCenter: Vec3 = { x: -16, y: -62, z: -48 };
  const upAxis = norm3({ x: -0.24, y: 0.94, z: -0.24 });
  const rightAxis = norm3(cross3({ x: 0, y: 0, z: 1 }, upAxis));
  const normalAxis = norm3(cross3(rightAxis, upAxis)); // Points outward toward -Z / back-left!

  const hw = 34; // Half-width
  const hh = 24; // Half-height
  const hd = 3.2; // Solid 3D half-thickness so edge-on view is a solid thick envelope!

  const toWorld = (lx: number, ly: number, lz: number): Vec3 => ({
    x: envCenter.x + rightAxis.x * lx + upAxis.x * ly + normalAxis.x * lz,
    y: envCenter.y + rightAxis.y * lx + upAxis.y * ly + normalAxis.y * lz,
    z: envCenter.z + rightAxis.z * lx + upAxis.z * ly + normalAxis.z * lz,
  });

  const paperFront: [number, number, number] = [255, 240, 244];
  const paperEdge: [number, number, number] = [234, 192, 206];
  const paperFlap: [number, number, number] = [248, 218, 228];
  const ribbonCol: [number, number, number] = [194, 78, 112];
  const sealCol: [number, number, number] = [184, 86, 102];

  const fTL = toWorld(-hw, -hh, hd);
  const fTR = toWorld(hw, -hh, hd);
  const fBR = toWorld(hw, hh, hd);
  const fBL = toWorld(-hw, hh, hd);

  const bTL = toWorld(-hw, -hh, -hd);
  const bTR = toWorld(hw, -hh, -hd);
  const bBR = toWorld(hw, hh, -hd);
  const bBL = toWorld(-hw, hh, -hd);

  // 6 Solid Box Faces of the Envelope
  polys.push({ verts: [fTL, fTR, fBR, fBL], baseRgb: paperFront, tag: 'envelope' });
  polys.push({ verts: [bTR, bTL, bBL, bBR], baseRgb: paperFront, tag: 'envelope' });
  polys.push({ verts: [bTL, bTR, fTR, fTL], baseRgb: paperEdge, tag: 'envelope' });
  polys.push({ verts: [fBL, fBR, bBR, bBL], baseRgb: paperEdge, tag: 'envelope' });
  polys.push({ verts: [bTL, fTL, fBL, bBL], baseRgb: paperEdge, tag: 'envelope' });
  polys.push({ verts: [fTR, bTR, bBR, fBR], baseRgb: paperEdge, tag: 'envelope' });

  // Triangular Envelope Flap Relief on Outward Face
  polys.push({
    verts: [
      toWorld(-hw + 1, -hh + 0.5, hd + 0.5),
      toWorld(hw - 1, -hh + 0.5, hd + 0.5),
      toWorld(0, 3, hd + 0.7),
    ],
    baseRgb: paperFlap,
    tag: 'envelope',
  });

  // 3D Raised Horizontal & Vertical Satin Ribbons Wrapping Across the Envelope
  const rw = 3.8;
  const rd = hd + 1.1;
  polys.push({
    verts: [
      toWorld(-hw - 0.3, -rw, rd),
      toWorld(hw + 0.3, -rw, rd),
      toWorld(hw + 0.3, rw, rd),
      toWorld(-hw - 0.3, rw, rd),
    ],
    baseRgb: ribbonCol,
    shininess: 0.35,
    tag: 'envelope',
  });
  polys.push({
    verts: [
      toWorld(-rw, -hh - 0.3, rd),
      toWorld(rw, -hh - 0.3, rd),
      toWorld(rw, hh + 0.3, rd),
      toWorld(-rw, hh + 0.3, rd),
    ],
    baseRgb: ribbonCol,
    shininess: 0.35,
    tag: 'envelope',
  });

  // 3D Octagonal Embossed Rose-Gold Wax Seal Disc on the Knot
  const sealSegs = 10;
  const sealR = 8.2;
  const sealZ = hd + 2.1;
  for (let s = 0; s < sealSegs; s += 1) {
    const a0 = (s / sealSegs) * Math.PI * 2;
    const a1 = ((s + 1) / sealSegs) * Math.PI * 2;
    polys.push({
      verts: [
        toWorld(0, 0, sealZ + 0.5),
        toWorld(Math.cos(a0) * sealR, Math.sin(a0) * sealR, sealZ),
        toWorld(Math.cos(a1) * sealR, Math.sin(a1) * sealR, sealZ),
      ],
      baseRgb: sealCol,
      shininess: 0.55,
      tag: 'seal',
    });
  }

  return { center: envCenter, outwardNormal: normalAxis };
}

export class VolumetricBouquet3DScene {
  private polys: Poly3D[] = [];
  private envCenter: Vec3 = { x: 0, y: -60, z: -48 };
  private envNormal: Vec3 = { x: 0, y: 0, z: -1 };

  constructor() {
    this.buildGeometry();
  }

  private buildGeometry() {
    const polys: Poly3D[] = [];

    // 1. CONTINUOUS 3D SPIRAL FLORIST PAPER WRAPPING CONE (Zero Flat 2D Plane Gaps!)
    const uSegs = 34;
    const vSegs = 14;
    const totalAngle = Math.PI * 2.28; // Overlapping French spiral cornet fold!
    const waistY = 58;

    const conePoint = (iu: number, iv: number, radiusScale = 1, yOffset = 0): Vec3 => {
      const u = (iu / uSegs) * totalAngle;
      const v = iv / vSegs; // 0 = bottom stem wrap, 1 = wide flared top collar
      const spiralOffset = (iu / uSegs) * 4.5 * v;

      // Hourglass-cornet florist silhouette: flared bottom skirt -> pinched ribbon waist -> wide pleated top!
      let y: number;
      let r: number;
      if (v < 0.28) {
        // Flared bottom paper skirt below the satin ribbon waist
        const k = v / 0.28; // 0 at bottom edge (y=128), 1 at waist (y=58)
        y = 128 - k * (128 - waistY) + yOffset;
        r = (36 - k * 15) * radiusScale;
      } else {
        // Upper bouquet cone from waist (y=58) up to pleated crown (y=-58)
        const k = (v - 0.28) / 0.72;
        y = waistY - k * (waistY - -56) + yOffset;
        const pleatWave = 1 + 0.065 * Math.sin(u * 5 + 0.6) * Math.pow(k, 1.4);
        // Back of paper wrapper rises slightly higher like a real French florist cone!
        const crownLift = Math.cos(u - Math.PI) * 18 * Math.pow(k, 1.6);
        y -= crownLift;
        r = (21 + Math.pow(k, 0.92) * 76) * pleatWave * radiusScale + spiralOffset;
      }

      return {
        x: Math.sin(u) * r,
        y,
        z: Math.cos(u) * r,
      };
    };

    const outerLow: [number, number, number] = [232, 168, 188];
    const outerHigh: [number, number, number] = [252, 224, 233];

    for (let iv = 0; iv < vSegs; iv += 1) {
      const col = lerpColor(outerLow, outerHigh, iv / vSegs);
      for (let iu = 0; iu < uSegs; iu += 1) {
        const p00 = conePoint(iu, iv, 1, 0);
        const p10 = conePoint(iu + 1, iv, 1, 0);
        const p11 = conePoint(iu + 1, iv + 1, 1, 0);
        const p01 = conePoint(iu, iv + 1, 1, 0);
        polys.push({
          verts: [p00, p10, p11, p01],
          baseRgb: col,
          doubleSided: true,
          tag: 'paper',
        });
      }
    }

    // 2. INNER CREAM-VELLUM TISSUE COLLAR LINING
    const vellumCol: [number, number, number] = [255, 246, 248];
    for (let iv = 5; iv < vSegs; iv += 1) {
      for (let iu = 0; iu < 26; iu += 1) {
        const u0 = (iu / 26) * Math.PI * 2;
        const u1 = ((iu + 1) / 26) * Math.PI * 2;
        const k0 = (iv - 4) / (vSegs - 4);
        const k1 = (iv + 1 - 4) / (vSegs - 4);
        const r0 = 17 + k0 * 64 * (1 + 0.05 * Math.cos(u0 * 7));
        const r1 = 17 + k1 * 64 * (1 + 0.05 * Math.cos(u1 * 7));
        const y0 = waistY - 8 - k0 * 116;
        const y1 = waistY - 8 - k1 * 116;
        polys.push({
          verts: [
            { x: Math.sin(u0) * r0, y: y0, z: Math.cos(u0) * r0 },
            { x: Math.sin(u1) * r0, y: y0, z: Math.cos(u1) * r0 },
            { x: Math.sin(u1) * r1, y: y1, z: Math.cos(u1) * r1 },
            { x: Math.sin(u0) * r1, y: y1, z: Math.cos(u0) * r1 },
          ],
          baseRgb: vellumCol,
          doubleSided: true,
          tag: 'paper',
        });
      }
    }

    // 3. 360-DEGREE SATIN RIBBON WAIST BAND + 3D BOW LOOPS & FLOWING TAILS
    const ribCol: [number, number, number] = [196, 82, 116];
    const ribSegs = 24;
    for (let i = 0; i < ribSegs; i += 1) {
      const a0 = (i / ribSegs) * Math.PI * 2;
      const a1 = ((i + 1) / ribSegs) * Math.PI * 2;
      const rr = 23.5;
      polys.push({
        verts: [
          { x: Math.sin(a0) * rr, y: waistY - 7, z: Math.cos(a0) * rr },
          { x: Math.sin(a1) * rr, y: waistY - 7, z: Math.cos(a1) * rr },
          { x: Math.sin(a1) * (rr + 1), y: waistY + 7, z: Math.cos(a1) * (rr + 1) },
          { x: Math.sin(a0) * (rr + 1), y: waistY + 7, z: Math.cos(a0) * (rr + 1) },
        ],
        baseRgb: ribCol,
        shininess: 0.4,
        doubleSided: true,
        tag: 'ribbon',
      });
    }

    // 3D Curved Left & Right Satin Bow Loops on Front Waist (+Z)
    for (const dir of [-1, 1]) {
      const loopSegs = 12;
      for (let s = 0; s < loopSegs; s += 1) {
        const t0 = (s / loopSegs) * Math.PI;
        const t1 = ((s + 1) / loopSegs) * Math.PI;
        const mkBowPt = (t: number, wOff: number): Vec3 => ({
          x: dir * Math.sin(t) * 34,
          y: waistY + Math.sin(t * 2) * 9 + wOff,
          z: 25 + Math.sin(t) * 14,
        });
        polys.push({
          verts: [mkBowPt(t0, -6), mkBowPt(t1, -6), mkBowPt(t1, 6), mkBowPt(t0, 6)],
          baseRgb: [212, 96, 130],
          shininess: 0.45,
          doubleSided: true,
          tag: 'ribbon',
        });
      }

      // 3D Flowing Satin Ribbon Tails
      for (let s = 0; s < 6; s += 1) {
        const k0 = s / 6;
        const k1 = (s + 1) / 6;
        const tailPt = (k: number, wOff: number): Vec3 => ({
          x: dir * (5 + k * 24) + wOff,
          y: waistY + 4 + k * 58,
          z: 26 + Math.sin(k * Math.PI * 1.4) * 9 + k * 6,
        });
        polys.push({
          verts: [tailPt(k0, -5), tailPt(k0, 5), tailPt(k1, 5), tailPt(k1, -5)],
          baseRgb: [204, 88, 122],
          shininess: 0.4,
          doubleSided: true,
          tag: 'ribbon',
        });
      }
    }

    // 4. ARCHED 3D SAGE BOTANICAL LEAVES AROUND COLLAR RIM
    const leafSpecs: Array<{ pos: Vec3; dir: Vec3; len: number; w: number }> = [
      { pos: { x: -48, y: -52, z: 32 }, dir: { x: -0.7, y: 0.45, z: 0.5 }, len: 38, w: 13 },
      { pos: { x: 48, y: -52, z: 32 }, dir: { x: 0.7, y: 0.45, z: 0.5 }, len: 38, w: 13 },
      { pos: { x: -56, y: -58, z: -12 }, dir: { x: -0.85, y: 0.4, z: -0.2 }, len: 40, w: 13 },
      { pos: { x: 56, y: -58, z: -12 }, dir: { x: 0.85, y: 0.4, z: -0.2 }, len: 40, w: 13 },
      { pos: { x: 24, y: -64, z: -44 }, dir: { x: 0.35, y: 0.5, z: -0.75 }, len: 36, w: 12 },
      { pos: { x: 0, y: -50, z: 54 }, dir: { x: 0.05, y: 0.35, z: 0.88 }, len: 34, w: 12 },
    ];
    for (const lf of leafSpecs) {
      addLeaf3D(polys, lf.pos, lf.dir, lf.len, lf.w);
    }

    // 5. LUSH 3D DOME OF 8 MULTI-PETAL PEONIES, JULIET ROSES & RANUNCULUS BLOOMS
    const blooms: Array<{
      pos: Vec3;
      dir: Vec3;
      r: number;
      core: [number, number, number];
      outer: [number, number, number];
      petals: number;
    }> = [
      // Crown Top Hero Sarah Bernhardt Peony
      {
        pos: { x: 2, y: -88, z: 8 },
        dir: { x: 0.04, y: 0.96, z: 0.24 },
        r: 36,
        core: [214, 96, 130],
        outer: [253, 218, 229],
        petals: 30,
      },
      // Front-Center Juliet Peach-Blush Rose
      {
        pos: { x: -4, y: -64, z: 46 },
        dir: { x: -0.08, y: 0.68, z: 0.72 },
        r: 31,
        core: [224, 118, 136],
        outer: [254, 226, 228],
        petals: 26,
      },
      // Front-Left Pink Garden Ranunculus
      {
        pos: { x: -44, y: -68, z: 24 },
        dir: { x: -0.58, y: 0.72, z: 0.38 },
        r: 28,
        core: [198, 76, 114],
        outer: [248, 196, 214],
        petals: 26,
      },
      // Front-Right Blush Peony
      {
        pos: { x: 44, y: -68, z: 24 },
        dir: { x: 0.58, y: 0.72, z: 0.38 },
        r: 29,
        core: [218, 102, 134],
        outer: [253, 220, 230],
        petals: 26,
      },
      // Left Side French Tulip / Rose Cup (Ensures Left Profile -90 deg is Lush & Sculpted!)
      {
        pos: { x: -50, y: -74, z: -18 },
        dir: { x: -0.72, y: 0.64, z: -0.24 },
        r: 28,
        core: [210, 92, 124],
        outer: [251, 210, 224],
        petals: 24,
      },
      // Right Side Garden Rose Cup
      {
        pos: { x: 48, y: -76, z: -18 },
        dir: { x: 0.72, y: 0.64, z: -0.24 },
        r: 28,
        core: [222, 112, 132],
        outer: [254, 224, 228],
        petals: 24,
      },
      // Back-Right Blush Bloom (Frames the Tucked Envelope Next to It!)
      {
        pos: { x: 24, y: -78, z: -40 },
        dir: { x: 0.34, y: 0.72, z: -0.6 },
        r: 27,
        core: [204, 84, 118],
        outer: [249, 204, 219],
        petals: 24,
      },
    ];

    for (const b of blooms) {
      addFlower3D(polys, b.pos, b.dir, b.r, b.core, b.outer, b.petals);
    }

    // 6. SOLID 6-FACED 3D TUCKED ENVELOPE NESTLED IN BACK-LEFT FOLD OF THE BOUQUET!
    const envMeta = addTuckedEnvelope3D(polys);
    this.envCenter = envMeta.center;
    this.envNormal = envMeta.outwardNormal;

    this.polys = polys;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    cssWidth: number,
    cssHeight: number,
    rotXDeg: number,
    rotYDeg: number,
    highlightEnvelope = false
  ): EnvelopeHitProjection {
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const rx = (rotXDeg * Math.PI) / 180;
    const ry = (rotYDeg * Math.PI) / 180;

    const fov = 560;
    const camDist = 420;
    const cx = cssWidth * 0.5;
    const cy = cssHeight * 0.5 + 14;
    const scaleFit = Math.min(cssWidth, cssHeight) / 335;

    // Studio Key Light (Upper-Front-Left) + Warm Rose Rim Light
    const lightDir = norm3({ x: -0.42, y: -0.62, z: 0.66 });

    interface ProjectedFace {
      pts: Array<{ x: number; y: number }>;
      depth: number;
      fill: string;
    }

    const drawList: ProjectedFace[] = [];

    for (let i = 0; i < this.polys.length; i += 1) {
      const poly = this.polys[i];
      const tv = poly.verts.map((v) => rotateEuler(v, rx, ry));

      // Compute face normal in camera space
      const e1 = sub3(tv[1], tv[0]);
      const e2 = sub3(tv[2], tv[0]);
      let n = norm3(cross3(e1, e2));

      // Centroid in camera space (camera sits at (0, 0, +camDist) looking toward -Z)
      let mx = 0;
      let my = 0;
      let mz = 0;
      for (let k = 0; k < tv.length; k += 1) {
        mx += tv[k].x;
        my += tv[k].y;
        mz += tv[k].z;
      }
      const invLen = 1 / tv.length;
      mx *= invLen;
      my *= invLen;
      mz *= invLen;

      const viewVec = norm3({ x: -mx, y: -my, z: camDist - mz });
      let ndotv = dot3(n, viewVec);

      if (ndotv < 0) {
        if (!poly.doubleSided) continue;
        n = scale3(n, -1);
        ndotv = -ndotv;
      }

      // Painterly Half-Lambert Gouache Subsurface Shading (Zero Harsh Gray/Black Shadows!)
      const ndotl = dot3(n, lightDir);
      const halfLambert = Math.pow(ndotl * 0.5 + 0.5, 1.25);
      const rim = Math.pow(1 - Math.max(0, ndotv), 2.3) * 0.24;
      const spec =
        poly.shininess && ndotl > 0
          ? Math.pow(Math.max(0, dot3(norm3(add3(lightDir, viewVec)), n)), 14) *
            poly.shininess
          : 0;

      // Warm dusty-rose ambient shadow floor -> warm champagne sun highlight
      const [br, bg, bb] = poly.baseRgb;
      const shadowR = br * 0.66 + 18;
      const shadowG = bg * 0.56 + 6;
      const shadowB = bb * 0.62 + 12;

      let r = shadowR + (br * 1.05 - shadowR) * halfLambert + (rim + spec) * 255;
      let g = shadowG + (bg * 1.04 - shadowG) * halfLambert + (rim * 0.86 + spec) * 245;
      let b = shadowB + (bb * 1.04 - shadowB) * halfLambert + (rim * 0.9 + spec) * 240;

      if (highlightEnvelope && (poly.tag === 'envelope' || poly.tag === 'seal')) {
        r += 16;
        g += 12;
        b += 6;
      }

      const cr = Math.max(0, Math.min(255, Math.round(r)));
      const cg = Math.max(0, Math.min(255, Math.round(g)));
      const cb = Math.max(0, Math.min(255, Math.round(b)));

      const pts = tv.map((v) => {
        const zDist = Math.max(80, camDist - v.z);
        const persp = (fov / zDist) * scaleFit;
        return {
          x: cx + v.x * persp,
          y: cy + v.y * persp,
        };
      });

      drawList.push({
        pts,
        depth: mz,
        fill: `rgb(${cr},${cg},${cb})`,
      });
    }

    // Painter's depth sort back-to-front
    drawList.sort((a, b) => a.depth - b.depth);

    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.65;

    for (let i = 0; i < drawList.length; i += 1) {
      const f = drawList[i];
      ctx.beginPath();
      ctx.moveTo(f.pts[0].x, f.pts[0].y);
      for (let k = 1; k < f.pts.length; k += 1) {
        ctx.lineTo(f.pts[k].x, f.pts[k].y);
      }
      ctx.closePath();
      ctx.fillStyle = f.fill;
      ctx.strokeStyle = f.fill;
      ctx.fill();
      ctx.stroke();
    }

    // Project exact 3D Envelope Center & Outward Normal for Hit Detection & Pulsing HUD Target!
    const rotEnvCenter = rotateEuler(this.envCenter, rx, ry);
    const rotEnvNormal = rotateEuler(this.envNormal, rx, ry);
    const envViewDir = norm3({
      x: -rotEnvCenter.x,
      y: -rotEnvCenter.y,
      z: camDist - rotEnvCenter.z,
    });
    const facingScore = dot3(rotEnvNormal, envViewDir);
    const envZDist = Math.max(80, camDist - rotEnvCenter.z);
    const envPersp = (fov / envZDist) * scaleFit;

    return {
      isFacingCamera: facingScore > 0.36,
      facingScore,
      screenX: cx + rotEnvCenter.x * envPersp,
      screenY: cy + rotEnvCenter.y * envPersp,
      hitRadius: 38 * scaleFit,
    };
  }
}
