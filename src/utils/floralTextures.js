import * as THREE from 'three';

function loadImg(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function rgbToHsl(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
      default: break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  if (s === 0) return [l, l, l];
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)];
}

/**
 * Draws a black-background studio botanical image into a tile with silky smooth black->alpha extraction
 * and optional HSV/RGB tint transformation so zero dark box borders ever appear.
 */
function drawCutoutTile(ctx, img, dx, dy, size, transformFn, blackLow = 0.035, blackHigh = 0.145) {
  const tmp = document.createElement('canvas');
  tmp.width = size;
  tmp.height = size;
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  tctx.drawImage(img, 0, 0, size, size);
  const id = tctx.getImageData(0, 0, size, size);
  const d = id.data;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] / 255;
    let g = d[i + 1] / 255;
    let b = d[i + 2] / 255;
    const peak = Math.max(r, g, b);
    const alphaRaw = THREE.MathUtils.clamp((peak - blackLow) / (blackHigh - blackLow), 0, 1);
    const alpha = alphaRaw * alphaRaw * (3 - 2 * alphaRaw); // smoothstep

    if (transformFn && alpha > 0.004) {
      const out = transformFn(r, g, b, peak);
      r = out[0]; g = out[1]; b = out[2];
    }

    // Subtle un-premultiply lift keeps edges luminous instead of dark gray fringes
    if (alpha > 0.02 && alpha < 0.85) {
      const boost = 1.0 / Math.max(0.35, alpha);
      r = Math.min(1, r * Math.min(boost, 1.45));
      g = Math.min(1, g * Math.min(boost, 1.45));
      b = Math.min(1, b * Math.min(boost, 1.45));
    }

    d[i] = Math.round(r * 255);
    d[i + 1] = Math.round(g * 255);
    d[i + 2] = Math.round(b * 255);
    d[i + 3] = Math.round(alpha * 255);
  }
  tctx.putImageData(id, 0, 0);
  ctx.drawImage(tmp, dx, dy, size, size);
}

/**
 * Loads our photorealistic macro botanical flowers into a crisp 3×2 atlas texture:
 *   0: Pastel Pink Moonlight Garden Rose
 *   1: Pure White Shasta Daisy (also heart rim!)
 *   2: Ruffled Magenta-Pink Peony/Tulip
 *   3: Amethyst Lavender Peony (hue-graded from macro peony)
 *   4: Dew-Kissed Moonlit Sapphire Blue Rose
 *   5: Luminous Golden-Amber Star Blossom (warm-graded from macro daisy)
 */
export async function loadPhotorealFloralAtlas() {
  const [rosePink, daisyWhite, peonyMag, roseBlue] = await Promise.all([
    loadImg('/sprites/rose-pink.jpg'),
    loadImg('/sprites/daisy-white.jpg'),
    loadImg('/sprites/peony-magenta.jpg'),
    loadImg('/sprites/rose-blue.jpg'),
  ]);

  const tile = 384;
  const canvas = document.createElement('canvas');
  canvas.width = tile * 3;
  canvas.height = tile * 2;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Tile 0: Pastel Pink Rose
  drawCutoutTile(ctx, rosePink, 0, 0, tile, null, 0.03, 0.13);
  // Tile 1: White Shasta Daisy
  drawCutoutTile(ctx, daisyWhite, tile, 0, tile, null, 0.035, 0.14);
  // Tile 2: Ruffled Magenta Peony/Tulip
  drawCutoutTile(ctx, peonyMag, tile * 2, 0, tile, null, 0.03, 0.13);
  // Tile 3: Amethyst Lavender Peony
  drawCutoutTile(ctx, peonyMag, 0, tile, tile, (r, g, b) => {
    const [h, s, l] = rgbToHsl(r, g, b);
    return hslToRgb((h + 0.78) % 1, Math.min(1, s * 1.12), Math.min(1, l * 1.06));
  }, 0.03, 0.13);
  // Tile 4: Moonlit Sapphire Blue Rose
  drawCutoutTile(ctx, roseBlue, tile, tile, tile, (r, g, b) => {
    // Deepen moonlit sapphire saturation gently so dew drops pop against night sky
    return [Math.min(1, r * 0.94), Math.min(1, g * 1.02), Math.min(1, b * 1.12)];
  }, 0.03, 0.13);
  // Tile 5: Glowing Golden-Amber Blossom
  drawCutoutTile(ctx, daisyWhite, tile * 2, tile, tile, (r, g, b) => {
    return [Math.min(1, r * 1.12 + 0.05), Math.min(1, g * 0.94 + 0.02), Math.min(1, b * 0.56)];
  }, 0.035, 0.14);

  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.magFilter = THREE.LinearFilter;
  atlas.needsUpdate = true;

  // Also return individual hero bloom textures for close-up sculpted 3D garden flowers!
  const makeHeroTex = (col, row) => {
    const hc = document.createElement('canvas');
    hc.width = tile;
    hc.height = tile;
    hc.getContext('2d').drawImage(canvas, col * tile, row * tile, tile, tile, 0, 0, tile, tile);
    const t = new THREE.CanvasTexture(hc);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  return {
    atlas,
    heroTextures: [
      makeHeroTex(0, 0), // pink rose
      makeHeroTex(1, 0), // white daisy
      makeHeroTex(2, 0), // magenta peony
      makeHeroTex(0, 1), // lavender peony
      makeHeroTex(1, 1), // blue moonlit rose
      makeHeroTex(2, 1), // golden amber blossom
    ],
  };
}

/**
 * Extracts the symmetrical RIGHT wing pair from our photorealistic glowing butterfly
 * (`butterfly-base.jpg`) with clean black->alpha extraction into 4 luminous colorways!
 * Left wing simply mirrors the right wing geometry via rotation.y in ButterflySwarm.
 */
export async function loadPhotorealButterflyTextures() {
  const img = await loadImg('/sprites/butterfly-base.jpg');
  const w = 256;
  const h = 384;

  const variants = [
    // 0: Original Rose-Magenta & Champagne-Gold
    null,
    // 1: Electric Morpho Sapphire & Cyan
    (r, g, b) => {
      const [hue, s, l] = rgbToHsl(r, g, b);
      return hslToRgb((hue + 0.56) % 1, Math.min(1, s * 1.35 + 0.12), Math.min(1, l * 1.08));
    },
    // 2: Moonlit Pearl-White & Silver-Blue
    (r, g, b) => {
      const lum = Math.min(1, (0.3 * r + 0.59 * g + 0.11 * b) * 1.18);
      return [lum * 0.92, lum * 0.96, Math.min(1, lum * 1.08)];
    },
    // 3: Amethyst Violet & Lavender Starlight
    (r, g, b) => {
      const [hue, s, l] = rgbToHsl(r, g, b);
      return hslToRgb((hue + 0.78) % 1, Math.min(1, s * 1.25 + 0.1), Math.min(1, l * 1.06));
    },
  ];

  return variants.map((fn) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    // Crop right half starting exactly at centerline (img.width * 0.50)
    ctx.drawImage(img, img.width * 0.50, 0, img.width * 0.46, img.height, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i] / 255;
      let g = d[i + 1] / 255;
      let b = d[i + 2] / 255;
      const peak = Math.max(r, g, b);
      const aRaw = THREE.MathUtils.clamp((peak - 0.025) / 0.16, 0, 1);
      const alpha = aRaw * aRaw * (3 - 2 * aRaw);
      if (fn && alpha > 0.005) {
        const out = fn(r, g, b);
        r = out[0]; g = out[1]; b = out[2];
      }
      d[i] = Math.round(r * 255);
      d[i + 1] = Math.round(g * 255);
      d[i + 2] = Math.round(b * 255);
      d[i + 3] = Math.round(alpha * 255);
    }
    ctx.putImageData(id, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Soft glowing radial bokeh / light orb texture.
 */
export function createGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,250,242,0.88)');
  g.addColorStop(0.55, 'rgba(235,225,255,0.28)');
  g.addColorStop(1, 'rgba(210,200,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial mist / cloud wisp texture.
 */
export function createMistTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const blobs = [
    [128, 128, 110, 0.34],
    [82, 138, 72, 0.28],
    [176, 132, 76, 0.26],
    [118, 102, 68, 0.22],
  ];
  blobs.forEach(([x, y, r, a]) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(225,236,255,${a})`);
    g.addColorStop(0.6, `rgba(195,212,250,${a * 0.4})`);
    g.addColorStop(1, 'rgba(180,200,245,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
