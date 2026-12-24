export const skyVertexShader = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/**
 * Darker, moodier, cinematic midnight sky so glowing flowers, moonlight shafts,
 * and fireflies pop naturally with rich velvet contrast instead of looking bright.
 */
export const skyFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uNightFactor;
  uniform float uTwilightFocus;
  uniform float uMoonGlow;

  varying vec3 vWorldPos;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

    // Deep atmospheric obsidian-emerald / midnight indigo
    vec3 zenith = vec3(0.004, 0.009, 0.026);
    vec3 mid = vec3(0.014, 0.026, 0.068);
    vec3 horizon = vec3(0.026, 0.044, 0.078);

    vec3 col = mix(horizon, mix(mid, zenith, smoothstep(0.45, 0.90, h)), smoothstep(0.28, 0.64, h));

    // Subtle soft silver-blue moon scatter
    vec3 moonDir = normalize(vec3(0.32, 0.28, -1.0));
    float md = max(dot(dir, moonDir), 0.0);
    col += vec3(0.24, 0.36, 0.62) * (pow(md, 10.0) * 0.16 + pow(md, 48.0) * 0.28) * (1.0 - uTwilightFocus * 0.65);

    // Very subtle dark midnight cloud veils
    float neb1 = noise(vec2(dir.x * 2.8 + uTime * 0.02, dir.y * 2.2 - uTime * 0.012));
    float neb2 = noise(vec2(dir.x * 5.0 - uTime * 0.018, dir.y * 3.6 + uTime * 0.015));
    float veil = smoothstep(0.42, 0.90, neb1 * 0.58 + neb2 * 0.42) * smoothstep(-0.15, 0.55, dir.y);
    col += mix(vec3(0.03, 0.018, 0.065), vec3(0.012, 0.045, 0.062), neb2) * veil * 0.55;

    // Gentle deep mossy night tone blending smoothly toward the surrounding grassland
    col = mix(col, vec3(0.010, 0.032, 0.022), uTwilightFocus * 0.52);

    gl_FragColor = vec4(col, 1.0);
  }
`;
