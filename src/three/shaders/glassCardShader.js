export const glassSheenVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const glassSheenFragmentShader = /* glsl */ `
  uniform vec2 uPointer;
  uniform float uHover;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    // Dynamic diagonal specular glass reflection tracking cursor position
    vec2 lightPos = vec2(0.5 + uPointer.x * 0.45, 0.55 + uPointer.y * 0.42);
    float dist = length(vUv - lightPos);
    float specular = exp(-dist * dist * 6.5) * (0.09 + uHover * 0.11);

    // Subtle diagonal glass sweep ribbon
    float band = vUv.x * 0.72 + vUv.y * 0.52 - (0.62 + uPointer.x * 0.18 - uPointer.y * 0.12 + sin(uTime * 0.35) * 0.04);
    float streak = exp(-band * band * 26.0) * (0.065 + uHover * 0.06);

    // Fresnel rim kiss along rounded card perimeter
    vec2 c = (vUv - 0.5) * 2.0;
    float edge = smoothstep(0.68, 1.0, max(abs(c.x), abs(c.y)));
    float rim = edge * (0.14 + uHover * 0.10);

    vec3 sheenColor = mix(vec3(0.95, 0.90, 1.0), vec3(1.0, 0.94, 0.86), vUv.y);
    float alpha = clamp(specular + streak + rim * 0.55, 0.0, 0.34);
    gl_FragColor = vec4(sheenColor, alpha);
  }
`;
