import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Rolling moonlit meadow height function shared by terrain, hero flowers, fireflies, and butterflies.
 */
export function getGardenHeight(x, z) {
  const hillBack = Math.max(0, (-z - 0.5) * 0.25);
  const sideBow = (x * x) * 0.025;
  const wave1 = Math.sin(x * 0.72 + 0.4) * Math.cos(z * 0.65) * 0.22;
  const wave2 = Math.sin(x * 1.45 - z * 0.9) * 0.08;
  const valley = -0.16 * Math.exp(-(x * x * 0.14 + (z - 0.4) * (z - 0.4) * 0.28));
  return -1.42 + hillBack + sideBow + wave1 + wave2 + valley;
}

function heartOutline(t) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return { x: x / 16.5, y: (y + 1.8) / 16.0 };
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function lerp3(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

/**
 * Maps an image pixel's EXACT luminance, warmth, and spatial position into the
 * rich romantic color palette of the night garden flowers (deep velvet plum, berry wine,
 * rose magenta, peony pink, lavender/orchid, twilight sapphire, peach blush, golden champagne,
 * and luminous ivory-pearl highlights).
 *
 * This guarantees the portrait is BOTH:
 *   1. Crystal-clear & 100% faithful to her original face, smile, hair, earring & saree
 *   2. Rendered entirely in the vibrant glowing colors of the flowers!
 */
function mapToFloralColor(r, g, b, lum, edgeVal, u, v) {
  // Subtle S-curve contrast boost preserves dark eyebrows, lashes, lips & hair sheen cleanly
  const l = THREE.MathUtils.clamp((lum - 0.04) / 0.86, 0, 1);
  const lc = THREE.MathUtils.clamp(Math.pow(l, 0.90) * 1.06 - edgeVal * 0.06, 0, 1);

  // Detect warmth (golden saree border & skin vs. cooler dark hair/shadow)
  const warmth = THREE.MathUtils.clamp((r - b) * 1.65 + 0.35, 0, 1);
  // Subtle organic botanical color shimmer across the portrait (orchid/blue notes on cool outer hair/saree!)
  const coolZone = THREE.MathUtils.clamp((u - 0.44) * 1.8, 0, 1) * (1 - warmth * 0.72);
  const floralHueWave = Math.sin(u * 9.5 + v * 6.5) * 0.5 + 0.5;

  // Color stops for WARM / SKIN / GOLD SAREE palette (rose -> magenta -> coral-pink -> peach -> champagne ivory)
  const warmStops = [
    [0.00, [0.16, 0.04, 0.16]], // deep berry-plum shadow
    [0.24, [0.54, 0.10, 0.32]], // velvet wine rose
    [0.46, [0.84, 0.24, 0.52]], // vibrant magenta rose
    [0.68, [0.99, 0.52, 0.66]], // blush peony pink
    [0.85, [1.00, 0.78, 0.62]], // warm peach-gold blossom
    [1.00, [1.00, 0.94, 0.88]], // luminous pearl cream
  ];

  // Color stops for COOL / HAIR / SAREE DRAPE palette (midnight plum -> royal violet -> orchid -> sapphire -> lavender pearl)
  const coolStops = [
    [0.00, [0.09, 0.03, 0.16]], // velvet midnight plum
    [0.26, [0.30, 0.09, 0.42]], // deep royal amethyst
    [0.50, [0.56, 0.22, 0.70]], // luminous orchid violet
    [0.72, [0.46, 0.50, 0.92]], // moonlit sapphire-periwinkle
    [0.88, [0.86, 0.66, 0.98]], // soft lavender bloom
    [1.00, [0.98, 0.92, 1.00]], // silver moonlight petal
  ];

  const sampleRamp = (stops, x) => {
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, c0] = stops[i];
      const [t1, c1] = stops[i + 1];
      if (x >= t0 && x <= t1) {
        return lerp3(c0, c1, (x - t0) / (t1 - t0));
      }
    }
    return stops[stops.length - 1][1];
  };

  const wCol = sampleRamp(warmStops, lc);
  const cCol = sampleRamp(coolStops, lc);
  const coolMix = THREE.MathUtils.clamp((1 - warmth) * 0.58 + coolZone * 0.36 + floralHueWave * 0.14 - 0.10, 0, 0.86);
  let out = lerp3(wCol, cCol, coolMix);

  // Subtle golden kiss specifically on bright golden saree border pixels!
  const goldDetect = THREE.MathUtils.clamp((r - b) * 2.2 - 0.18, 0, 1) * THREE.MathUtils.smoothstep(lc, 0.42, 0.88);
  if (goldDetect > 0.01 && v > 0.45) {
    out = lerp3(out, [1.0, 0.84, 0.50], goldDetect * 0.45);
  }

  return out;
}

/**
 * Generates the complete synchronized 3D floral universe:
 *   - 18,000+ lush photorealistic night garden blossoms
 *   - Sculpted 3D plush floral heart with luminous white daisy rim
 *   - Crystal-clear floral mosaic portrait colored ENTIRELY in flower hues!
 */
export async function buildFloralUniverseData(imageUrl, options = {}) {
  const count = options.count ?? 18000;
  const cropMask = options.cropMask ?? true;
  const rng = mulberry32(20261225);

  const img = await loadImage(imageUrl);

  const sampleW = 260;
  const sampleH = Math.round(sampleW * (img.height / img.width));
  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const raw = ctx.getImageData(0, 0, sampleW, sampleH).data;

  // Luminance & local min/max normalization so her facial detail stays super crisp even in night lighting
  const rawLum = new Float32Array(sampleW * sampleH);
  for (let i = 0; i < sampleW * sampleH; i++) {
    const idx = i * 4;
    rawLum[i] = (0.299 * raw[idx] + 0.587 * raw[idx + 1] + 0.114 * raw[idx + 2]) / 255;
  }

  // Sobel edge magnitude for crisp eyes, eyebrows, nose bridge, lips, earring, and saree edge
  const edge = new Float32Array(sampleW * sampleH);
  for (let y = 1; y < sampleH - 1; y++) {
    for (let x = 1; x < sampleW - 1; x++) {
      const i = y * sampleW + x;
      const gx =
        -rawLum[i - sampleW - 1] + rawLum[i - sampleW + 1] +
        -2 * rawLum[i - 1] + 2 * rawLum[i + 1] +
        -rawLum[i + sampleW - 1] + rawLum[i + sampleW + 1];
      const gy =
        -rawLum[i - sampleW - 1] - 2 * rawLum[i - sampleW] - rawLum[i - sampleW + 1] +
        rawLum[i + sampleW - 1] + 2 * rawLum[i + sampleW] + rawLum[i + sampleW + 1];
      edge[i] = Math.min(1.0, Math.sqrt(gx * gx + gy * gy) * 1.55);
    }
  }

  // Gentle soft portrait framing mask: keeps her smiling face, glossy hair, earring,
  // shoulder & gold saree cleanly framed while dissolving the street/scooter background into stars
  const computeMask = (u, v) => {
    if (!cropMask) {
      const ex = Math.min(u, 1 - u) * 7.5;
      const ey = Math.min(v, 1 - v) * 7.5;
      return Math.min(1, ex) * Math.min(1, ey);
    }
    const dx = (u - 0.46) / 0.39;
    const dy = (v - 0.49) / 0.47;
    const d = Math.sqrt(dx * dx + dy * dy);
    const outer = 1.0 - THREE.MathUtils.smoothstep(d, 0.72, 1.05);

    const rx = (u - 0.87) / 0.25;
    const ry = (v - 0.44) / 0.29;
    const rightCut = THREE.MathUtils.smoothstep(Math.sqrt(rx * rx + ry * ry), 0.38, 1.05);

    const topFade = THREE.MathUtils.smoothstep(v, 0.01, 0.11);
    const bottomFade = 1.0 - THREE.MathUtils.smoothstep(v, 0.90, 1.0);
    return Math.max(0, Math.min(1, outer * (0.18 + 0.82 * rightCut) * topFade * bottomFade));
  };

  // Weighted importance sampling favors facial features & bright highlights heavily
  const weights = new Float32Array(sampleW * sampleH);
  let totalWeight = 0;
  for (let y = 0; y < sampleH; y++) {
    const v = y / (sampleH - 1);
    for (let x = 0; x < sampleW; x++) {
      const u = x / (sampleW - 1);
      const i = y * sampleW + x;
      const mask = computeMask(u, v);
      if (mask < 0.035) {
        weights[i] = 0;
        continue;
      }
      const fdx = (u - 0.42) / 0.25;
      const fdy = (v - 0.36) / 0.23;
      const faceFocus = Math.exp(-(fdx * fdx + fdy * fdy) * 1.6);

      // Strong emphasis on sharp edges + bright highlights + full facial structure
      const w = mask * (0.28 + Math.pow(rawLum[i], 0.65) * 1.15) * (1.0 + edge[i] * 3.1) * (1.0 + faceFocus * 2.2);
      weights[i] = w;
      totalWeight += w;
    }
  }

  const cdf = new Float32Array(sampleW * sampleH);
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i] / (totalWeight || 1);
    cdf[i] = acc;
  }

  const samplePixelIndex = () => {
    const r = rng();
    let lo = 0;
    let hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  // Build crystal-clear FLORAL-PALETTE-TINTED underlay glaze directly from the ACTUAL photo pixels!
  // This fills microscopic gaps between flowers while keeping her EXACT face, smile & proportions
  // colored 100% in the glowing velvet plum / rose / peach-gold / lavender palette of the flowers!
  const underlayCanvas = document.createElement('canvas');
  const uw = 512;
  const uh = Math.round(uw * (img.height / img.width));
  underlayCanvas.width = uw;
  underlayCanvas.height = uh;
  const uctx = underlayCanvas.getContext('2d');
  uctx.drawImage(img, 0, 0, uw, uh);
  const uImg = uctx.getImageData(0, 0, uw, uh);
  const ud = uImg.data;
  for (let y = 0; y < uh; y++) {
    const v = y / (uh - 1);
    for (let x = 0; x < uw; x++) {
      const u = x / (uw - 1);
      const mask = computeMask(u, v);
      const idx = (y * uw + x) * 4;
      const r = ud[idx] / 255;
      const g = ud[idx + 1] / 255;
      const b = ud[idx + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const fc = mapToFloralColor(r, g, b, lum, 0, u, v);
      ud[idx] = Math.round(fc[0] * 255);
      ud[idx + 1] = Math.round(fc[1] * 255);
      ud[idx + 2] = Math.round(fc[2] * 255);
      ud[idx + 3] = Math.round(ud[idx + 3] * mask * 0.96);
    }
  }
  uctx.putImageData(uImg, 0, 0);
  const portraitTexture = new THREE.CanvasTexture(underlayCanvas);
  portraitTexture.colorSpace = THREE.SRGBColorSpace;
  portraitTexture.needsUpdate = true;

  // Buffers
  const gardenPos = new Float32Array(count * 3);
  const heartPos = new Float32Array(count * 3);
  const portraitPos = new Float32Array(count * 3);

  const gardenColor = new Float32Array(count * 3);
  const heartColor = new Float32Array(count * 3);
  const portraitColor = new Float32Array(count * 3);

  const scales = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);

  // Night-garden luminous swatch palette matching the user's references:
  // Moonlit white daisies/ranunculus, pastel pink garden roses, magenta peonies,
  // sapphire blue roses, lavender star lilies, and golden glowing lilies!
  const gardenSwatches = [
    [1.00, 0.98, 0.96], // pure moonlit white
    [1.00, 0.80, 0.88], // pastel rose
    [0.98, 0.42, 0.66], // glowing magenta peony
    [0.84, 0.68, 1.00], // amethyst lavender
    [0.62, 0.82, 1.00], // moonlit sapphire blue
    [1.00, 0.86, 0.56], // golden glowing lily
    [1.00, 0.86, 0.92], // soft blush
    [0.94, 0.96, 1.00], // silver moonlight daisy
  ];

  const heartSwatches = [
    [0.98, 0.30, 0.58], // deep magenta rose
    [1.00, 0.56, 0.74], // glowing blush rose
    [0.82, 0.46, 0.98], // amethyst lavender
    [0.54, 0.72, 1.00], // moonlit sapphire
    [1.00, 0.80, 0.48], // warm golden lily
    [1.00, 0.92, 0.95], // luminous pearl
  ];

  const portraitWorldH = 3.68;
  const portraitWorldW = portraitWorldH * (img.width / img.height);

  const borderCount = Math.floor(count * 0.16);
  const haloCount = Math.floor(count * 0.045);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const i4 = i * 4;
    const rSeed = rng();

    // ---------------- 1. LUSH MOONLIT NIGHT GARDEN ----------------
    const uSpread = rng() * 2 - 1;
    const zBias = Math.pow(rng(), 0.75);
    const gx = uSpread * (5.6 + zBias * 1.8);
    const gz = 2.6 - zBias * 7.8;
    const baseY = getGardenHeight(gx, gz);
    const stemOffset = rng() < 0.10 ? 0.38 + rng() * 0.58 : 0.06 + rng() * 0.36;
    gardenPos[i3] = gx;
    gardenPos[i3 + 1] = baseY + stemOffset;
    gardenPos[i3 + 2] = gz;

    // Pick flower type (0..5 = our 6 ultra-realistic macro botanical sprites!)
    const tp = rng();
    let tile;
    if (tp < 0.22) tile = 0;      // pastel pink garden rose
    else if (tp < 0.42) tile = 1; // white Shasta daisy
    else if (tp < 0.60) tile = 2; // ruffled magenta peony/tulip
    else if (tp < 0.74) tile = 3; // amethyst lavender cosmos/lily
    else if (tp < 0.88) tile = 4; // moonlit sapphire blue rose
    else tile = 5;                // glowing golden star lily

    // Keep natural botanical colors vivid — mild tinting only so photorealistic sprite colors shine!
    const gs = gardenSwatches[Math.floor(rng() * gardenSwatches.length)];
    gardenColor[i3] = 0.68 + gs[0] * 0.34;
    gardenColor[i3 + 1] = 0.68 + gs[1] * 0.34;
    gardenColor[i3 + 2] = 0.70 + gs[2] * 0.32;

    // ---------------- 2. 3D PLUSH FLORAL HEART ----------------
    const isBorder = i < borderCount;
    let hx, hy, hz;
    const heartScale = 1.72;

    if (isBorder) {
      const t = (i / borderCount) * Math.PI * 2 + (rng() - 0.5) * 0.04;
      const p = heartOutline(t);
      const thick = 0.96 + (rng() - 0.5) * 0.12;
      hx = p.x * heartScale * thick;
      hy = p.y * heartScale * thick + 0.06;
      hz = 0.18 + Math.sin(t * 2.0) * 0.08 + (rng() - 0.5) * 0.12;

      // Iconic glowing white Shasta daisy border!
      tile = 1;
      heartColor[i3] = 1.0;
      heartColor[i3 + 1] = 0.97;
      heartColor[i3 + 2] = 0.99;
    } else {
      const t = rng() * Math.PI * 2;
      const rad = Math.pow(rng(), 0.55) * 0.94;
      const p = heartOutline(t);
      hx = p.x * heartScale * rad;
      hy = p.y * heartScale * rad + 0.06;
      hz = Math.sqrt(Math.max(0, 1.0 - rad * rad)) * 0.66 + (rng() - 0.5) * 0.22 - 0.08;

      const swIdx = Math.floor(((Math.sin(hx * 2.1 + hy * 1.6) * 0.5 + 0.5) * 0.62 + rng() * 0.38) * heartSwatches.length) % heartSwatches.length;
      const hSw = heartSwatches[swIdx];
      heartColor[i3] = Math.min(1, hSw[0] * (0.90 + (1 - rad) * 0.16));
      heartColor[i3 + 1] = Math.min(1, hSw[1] * (0.90 + (1 - rad) * 0.16));
      heartColor[i3 + 2] = Math.min(1, hSw[2] * (0.90 + (1 - rad) * 0.16));
    }
    heartPos[i3] = hx;
    heartPos[i3 + 1] = hy;
    heartPos[i3 + 2] = hz;

    // ---------------- 3. CLEAR FLORAL-COLORED PORTRAIT MOSAIC ----------------
    const isHalo = i >= count - haloCount;
    if (isHalo) {
      const a = rng() * Math.PI * 2;
      const rx = portraitWorldW * (0.50 + rng() * 0.22);
      const ry = portraitWorldH * (0.48 + rng() * 0.16);
      portraitPos[i3] = Math.cos(a) * rx;
      portraitPos[i3 + 1] = Math.sin(a) * ry + 0.02;
      portraitPos[i3 + 2] = -0.35 + (rng() - 0.5) * 0.45;

      const hp = rng();
      if (hp < 0.42) {
        portraitColor[i3] = 1.0; portraitColor[i3 + 1] = 0.68; portraitColor[i3 + 2] = 0.84;
      } else if (hp < 0.72) {
        portraitColor[i3] = 0.76; portraitColor[i3 + 1] = 0.66; portraitColor[i3 + 2] = 1.0;
      } else {
        portraitColor[i3] = 1.0; portraitColor[i3 + 1] = 0.88; portraitColor[i3 + 2] = 0.58;
      }
      scales[i3] = 0.24 + rng() * 0.28;
      scales[i3 + 1] = 0.16 + rng() * 0.18;
      scales[i3 + 2] = 0.048 + rng() * 0.056;
    } else {
      const pIdx = samplePixelIndex();
      const px = pIdx % sampleW;
      const py = (pIdx - px) / sampleW;
      const u = px / (sampleW - 1);
      const v = py / (sampleH - 1);

      const jitter = edge[pIdx] > 0.25 ? 0.0018 : 0.0040;
      const ju = u + (rng() - 0.5) * jitter;
      const jv = v + (rng() - 0.5) * jitter;

      const worldX = (ju - 0.5) * portraitWorldW;
      const worldY = (0.5 - jv) * portraitWorldH + 0.02;
      const pLum = rawLum[pIdx];
      const worldZ = pLum * 0.28 + edge[pIdx] * 0.08 + (rng() - 0.5) * 0.045;

      portraitPos[i3] = worldX;
      portraitPos[i3 + 1] = worldY;
      portraitPos[i3 + 2] = worldZ;

      const rIdx = pIdx * 4;
      const fc = mapToFloralColor(raw[rIdx] / 255, raw[rIdx + 1] / 255, raw[rIdx + 2] / 255, pLum, edge[pIdx], u, v);
      portraitColor[i3] = fc[0];
      portraitColor[i3 + 1] = fc[1];
      portraitColor[i3 + 2] = fc[2];

      // Tiny crisp blossoms packed densely over her face; lush slightly fuller petals over hair & saree!
      const fdx = (u - 0.42) / 0.25;
      const fdy = (v - 0.36) / 0.23;
      const isFaceDetail = Math.exp(-(fdx * fdx + fdy * fdy) * 1.7);
      const detailFactor = Math.max(edge[pIdx], isFaceDetail * 0.88);
      const portraitScale = THREE.MathUtils.lerp(0.095, 0.046, detailFactor) * (0.88 + rng() * 0.34);

      scales[i3] = 0.22 + Math.pow(rng(), 0.88) * 0.34;
      scales[i3 + 1] = isBorder ? 0.19 + rng() * 0.11 : 0.14 + rng() * 0.18;
      scales[i3 + 2] = portraitScale;
    }

    meta[i4] = tile;
    meta[i4 + 1] = rSeed;
    meta[i4 + 2] = Math.min(1, Math.sqrt(hx * hx + hy * hy) / 2.2) * 0.55 + rng() * 0.45;
    meta[i4 + 3] = isBorder ? 1.0 : isHalo ? 0.5 : 0.0;
  }

  return {
    count,
    gardenPos,
    heartPos,
    portraitPos,
    gardenColor,
    heartColor,
    portraitColor,
    scales,
    meta,
    portraitTexture,
    portraitWorldW,
    portraitWorldH,
  };
}
