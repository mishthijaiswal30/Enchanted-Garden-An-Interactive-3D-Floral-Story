export const floralVertexShader = /* glsl */ `
  attribute vec3 aGardenPos;
  attribute vec3 aHeartPos;
  attribute vec3 aPortraitPos;

  attribute vec3 aGardenColor;
  attribute vec3 aHeartColor;
  attribute vec3 aPortraitColor;

  attribute vec3 aScales; // x: garden, y: heart, z: portrait
  attribute vec4 aMeta;   // x: tileIndex (0..5), y: seed, z: waveDelay, w: role (0=body, 0.5=halo, 1=borderDaisy)

  uniform float uTime;
  uniform float uBloom;
  uniform float uBreeze;
  uniform float uFireflyIntensity;
  uniform float uGardenToHeart;
  uniform float uHeartPulse;
  uniform float uHeartToPortrait;
  uniform float uVortexSwirl;
  uniform float uPortraitClarity;

  varying vec2 vUv;
  varying vec3 vColor;
  varying float vTile;
  varying float vAlpha;
  varying float vTwinkle;
  varying float vGlow;
  varying float vPortraitMix;

  void main() {
    vUv = uv;
    vTile = aMeta.x;
    float seed = aMeta.y;
    float delay = aMeta.z;
    float role = aMeta.w;

    float localHeart = smoothstep(0.0, 1.0, clamp((uGardenToHeart * 1.48) - delay * 0.48, 0.0, 1.0));
    float localPortrait = smoothstep(0.0, 1.0, clamp((uHeartToPortrait * 1.45) - delay * 0.45, 0.0, 1.0));
    vPortraitMix = localPortrait;

    // Gentle night breeze sway in the moonlit garden
    float swayAmt = (1.0 - localHeart) * (0.04 + uBreeze * 0.08);
    vec3 gardenP = aGardenPos;
    gardenP.x += sin(uTime * (0.85 + seed * 0.6) + gardenP.z * 0.7 + seed * 6.28) * swayAmt;
    gardenP.y += cos(uTime * (1.1 + seed * 0.5) + gardenP.x * 0.6) * swayAmt * 0.35;

    // Sweeping arc upward from garden to 3D heart
    float arcHeart = sin(localHeart * 3.14159265) * (0.48 + seed * 0.92);
    vec3 pHeart = aHeartPos;
    float pScale = 1.0 + uHeartPulse * (0.055 + 0.025 * sin(seed * 12.0));
    pHeart.xy *= pScale;
    pHeart.z += sin(uTime * 1.35 + seed * 6.28) * 0.032;

    vec3 pos = mix(gardenP, pHeart, localHeart);
    pos.z += arcHeart * 0.45;
    pos.y += arcHeart * 0.25;

    // Luminous spiral vortex from Heart -> Portrait
    vec3 pPort = aPortraitPos;
    pPort.y += sin(uTime * 0.85 + seed * 6.28) * (role > 0.2 && role < 0.8 ? 0.09 : 0.010);
    pPort.x += cos(uTime * 0.72 + seed * 10.0) * (role > 0.2 && role < 0.8 ? 0.07 : 0.005);

    float swirlBell = sin(localPortrait * 3.14159265) * uVortexSwirl;
    pos = mix(pos, pPort, localPortrait);

    if (swirlBell > 0.001) {
      float angle = swirlBell * (2.6 + seed * 4.0);
      float ca = cos(angle);
      float sa = sin(angle);
      vec2 rxz = mat2(ca, -sa, sa, ca) * pos.xy;
      pos.xy = mix(pos.xy, rxz * (1.0 + swirlBell * 0.45), swirlBell);
      pos.z += swirlBell * (0.85 + (seed - 0.5) * 1.8);
    }

    vec3 col = mix(aGardenColor, aHeartColor, localHeart);
    col = mix(col, aPortraitColor, localPortrait);

    // Fairy-light sparkle twinkle across blossoms
    float twinkle = 0.76 + 0.24 * sin(uTime * (2.1 + seed * 3.3) + seed * 42.0);
    vTwinkle = twinkle;

    // Warm golden glow kiss from drifting fireflies in Scene 2
    float ffWave = sin(pos.x * 1.3 + uTime * 0.85) * cos(pos.z * 1.1 - uTime * 0.7);
    float fireflyKiss = uFireflyIntensity * (1.0 - localHeart * 0.72) * smoothstep(0.15, 0.92, ffWave * 0.5 + 0.5);
    col += vec3(1.0, 0.80, 0.36) * fireflyKiss * 0.36;

    // Keep deep shadow flowers dark enough for crisp portrait likeness while highlights shimmer!
    if (role > 0.2 && role < 0.8) {
      col *= (0.9 + 0.45 * twinkle);
    }
    vColor = col;

    // Blossom sizing: garden lush & sculptural -> heart plush -> portrait crisp & dense!
    float budScale = smoothstep(0.0, 1.0, clamp((uBloom * 1.45) - (1.0 - seed) * 0.35, 0.22, 1.0));
    float sGarden = aScales.x * budScale;
    float sHeart = aScales.y * (1.0 + uHeartPulse * 0.085);
    float sPort = aScales.z * mix(1.22, 1.0, uPortraitClarity);
    float finalScale = mix(mix(sGarden, sHeart, localHeart), sPort, localPortrait);
    finalScale *= (1.0 + swirlBell * 0.34);

    // Camera-facing billboard quad so macro photorealistic petals always gleam lushly
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float rot = seed * 6.28318 + uTime * (0.12 + (seed - 0.5) * 0.16) * (1.0 - localPortrait * 0.85);
    float cr = cos(rot);
    float sr = sin(rot);
    vec2 corner = position.xy * finalScale;
    vec2 rotated = vec2(corner.x * cr - corner.y * sr, corner.x * sr + corner.y * cr);
    mvPos.xy += rotated;

    gl_Position = projectionMatrix * mvPos;

    float haloAlpha = (role > 0.2 && role < 0.8) ? mix(0.85, 0.45 + 0.4 * twinkle, localPortrait) : 1.0;
    vAlpha = haloAlpha * mix(0.96, 0.92, localPortrait);
    vGlow = fireflyKiss + (role > 0.85 ? 0.32 * localHeart : 0.0) + swirlBell * 0.32;
  }
`;

/**
 * Samples our crisp 3×2 PHOTOREALISTIC botanical flower atlas!
 * In garden/heart mode, preserves rich natural flower photography detail & colors.
 * In portrait mode, blends petal texture luminosity cleanly with the exact floral-mapped
 * portrait color so EVERY flower visibly shows delicate macro petals while forming a
 * razor-clear, unmistakable portrait in the vibrant colors of the flowers!
 */
export const floralFragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;

  varying vec2 vUv;
  varying vec3 vColor;
  varying float vTile;
  varying float vAlpha;
  varying float vTwinkle;
  varying float vGlow;
  varying float vPortraitMix;

  void main() {
    float col = mod(floor(vTile + 0.5), 3.0);
    float row = floor((floor(vTile + 0.5)) / 3.0);

    // Atlas is 3x2 (Canvas row 0 = top half v:[0.5..1.0], row 1 = bottom half v:[0..0.5])
    vec2 tileUv = vec2((col + vUv.x) / 3.0, (1.0 - row + vUv.y) / 2.0);
    vec4 tex = texture2D(uAtlas, tileUv);

    if (tex.a < 0.08) discard;

    // Extract normalized brightness of the photorealistic petal to carry rich texture into portrait tint!
    float texLum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    // Rich moody night grading for garden & heart (no blown-out glare!)
    vec3 gardenRgb = tex.rgb * vColor * 0.72;
    // Portrait tint: keeps crisp petal shading & golden stamen texture while hitting EXACT floral-mapped luminance!
    vec3 petalShade = mix(vec3(0.56), vec3(1.06), smoothstep(0.08, 0.92, texLum));
    vec3 portraitRgb = vColor * petalShade * 0.90;

    vec3 finalRgb = mix(gardenRgb, portraitRgb, vPortraitMix * 0.92);
    finalRgb += finalRgb * vGlow * 0.28;
    finalRgb *= (0.90 + vTwinkle * 0.08);

    gl_FragColor = vec4(finalRgb, tex.a * vAlpha);
  }
`;
