import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getGardenHeight } from '../../utils/portraitSampler';
import { storyState } from '../../state/storyState';
import { createMistTexture } from '../../utils/floralTextures';

/**
 * Shared realistic travelling wind-gust vertex & fragment shaders for our lush night grassland!
 * Produces natural rippling waves across thousands of curved 4-segment blades,
 * physically curving blade tips downward as gusts roll across the dark emerald meadow
 * with soft silver-blue moonlight specular glints on bent blades!
 */
const grassVertexShader = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uBreeze;
  uniform float uFieldMode; // 0 = ground meadow, 1 = curved upper aerial meadow backdrop

  varying float vHeight;
  varying float vGust;
  varying vec3 vColor;
  varying float vTipGlow;

  void main() {
    vHeight = clamp(position.y / 0.56, 0.0, 1.0);
    vColor = instanceColor;

    vec4 worldOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);

    // Multi-layered travelling wind gust wave sweeping diagonally across the grass field!
    vec2 windDir = normalize(vec2(0.86, 0.50));
    float spatial = dot(worldOrigin.xz + worldOrigin.xy * 0.6, windDir);

    float bigGust = sin(spatial * 0.68 - uTime * (1.25 + uBreeze * 0.85)) * 0.5 + 0.5;
    float gust2 = sin(spatial * 1.42 - uTime * (2.1 + uBreeze * 0.9) + worldOrigin.x * 0.35) * 0.5 + 0.5;
    float flutter = sin(uTime * (3.1 + aSeed * 2.4) + aSeed * 28.0 + worldOrigin.x * 1.8) * 0.22;

    float gustStrength = (bigGust * 0.65 + gust2 * 0.35) * (0.35 + uBreeze * 0.95);
    vGust = gustStrength;

    // Physical arc bending (bends cleanly along wind axis AND gently dips down in Y so blades never stretch!)
    float bendAmt = (gustStrength * 0.24 + flutter * 0.045) * (vHeight * vHeight);
    vec3 pos = position;
    pos.x += bendAmt * windDir.x * 1.1;
    if (uFieldMode < 0.5) {
      pos.z += bendAmt * windDir.y * 0.85;
      pos.y -= (bendAmt * bendAmt) * 0.92;
    } else {
      // On the angled upper aerial grassland backdrop behind Heart & Portrait, sway sideways + curl outward
      pos.y += bendAmt * 0.42;
      pos.z += bendAmt * 0.32;
    }

    // Gentle moonlight edge glint right on the crest of a rolling wind wave!
    vTipGlow = pow(vHeight, 2.0) * (0.35 + gustStrength * 0.95);

    gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(pos, 1.0);
  }
`;

const grassFragmentShader = /* glsl */ `
  uniform float uOpacity;
  uniform float uFirefly;
  uniform float uMoodDark;
  varying float vHeight;
  varying float vGust;
  varying vec3 vColor;
  varying float vTipGlow;

  void main() {
    // Rich dark forest emerald root -> luminous moonlit sage-emerald tip
    vec3 baseCol = vColor * mix(0.28, 1.08, vHeight);
    // Subtle dark moonlight sheen cresting across rippling grass waves
    vec3 moonKiss = vec3(0.20, 0.34, 0.44) * vTipGlow * 0.38;
    // Soft warm golden firefly kiss shimmering across blades
    vec3 ffKiss = vec3(0.95, 0.72, 0.28) * uFirefly * vHeight * (0.14 + vGust * 0.16);
    vec3 col = (baseCol + moonKiss + ffKiss) * uMoodDark;
    gl_FragColor = vec4(col, uOpacity);
  }
`;

/**
 * Generates a realistic slender tapered curved grass blade (4 segments, natural arch).
 */
function createRealisticBladeGeometry() {
  const segs = 4;
  const h = 0.56;
  const wBase = 0.026;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = t * h;
    // Graceful natural curve even when wind is calm
    const zCurve = t * t * 0.065;
    if (i < segs) {
      const halfW = wBase * (1.0 - t * 0.78);
      positions.push(-halfW, y, zCurve);
      positions.push(halfW, y, zCurve);
    } else {
      // Tapered razor-soft blade tip
      positions.push(0, y, zCurve + 0.015);
    }
  }

  for (let i = 0; i < segs - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const tipIdx = segs * 2;
  const lastL = (segs - 1) * 2;
  indices.push(lastL, lastL + 1, tipIdx);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Expansive, moody, wind-swept moonlit grassland that stays alive throughout EVERY scene!
 * - In the Garden scenes (1-3): rich rolling dark-emerald meadow floor with 7,500 swaying blades
 * - In the Upper Aerial Heart & Portrait scenes (4-5): seamlessly fills the entire background
 *   behind the Heart & Portrait with a lush, wind-rippling grassland meadow + wild edge blossoms
 *   so there is NEVER an empty dark screen!
 */
export function GardenTerrain({ heroTextures }) {
  const groundGrassRef = useRef();
  const backdropGrassRef = useRef();
  const groundGrassMatRef = useRef();
  const backdropGrassMatRef = useRef();
  const backdropGroupRef = useRef();
  const backdropGroundMatRef = useRef();
  const terrainMatRef = useRef();
  const mistRefs = useRef([]);
  const wildFlowerGroupRef = useRef();

  const mistTex = useMemo(() => createMistTexture(), []);
  const bladeGeo = useMemo(() => createRealisticBladeGeometry(), []);

  // Rolling ground meadow terrain (oversized for seamless full-bleed widescreen coverage)
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(24, 16, 76, 56);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 1.3;
      const y = getGardenHeight(x, z);
      pos.setZ(i, z);
      pos.setY(i, y);

      const n = Math.sin(x * 1.15) * Math.cos(z * 1.25) * 0.5 + 0.5;
      const n2 = Math.sin(x * 2.6 + z * 2.2) * 0.5 + 0.5;
      const depthFade = THREE.MathUtils.clamp((-z + 2.8) / 8.5, 0, 1);
      // Rich velvet midnight moss (dark & natural — zero flat bright green!)
      c.setRGB(
        THREE.MathUtils.lerp(0.014, 0.036, n) * (1 - depthFade * 0.4),
        THREE.MathUtils.lerp(0.055, 0.115, n * 0.7 + n2 * 0.3) * (1 - depthFade * 0.32),
        THREE.MathUtils.lerp(0.038, 0.072, n) * (1 - depthFade * 0.2)
      );
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Lush rolling aerial grass meadow backing for the Heart & Portrait upper view (edge-to-edge full-screen)
  const backdropPlaneGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(20, 12.5, 56, 40);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Subtle organic rolling contour toward viewer
      const z = Math.sin(x * 0.55) * Math.cos(y * 0.6) * 0.28 - (x * x) * 0.012 - (y * y) * 0.014;
      pos.setZ(i, z);

      const n = Math.sin(x * 0.9 + 0.5) * Math.cos(y * 0.85) * 0.5 + 0.5;
      const centerDark = 1.0 - Math.exp(-(x * x * 0.18 + y * y * 0.22)) * 0.38;
      // Deeper dark forest-emerald vignette directly behind Heart & Portrait for crisp contrast!
      c.setRGB(
        THREE.MathUtils.lerp(0.012, 0.032, n) * centerDark,
        THREE.MathUtils.lerp(0.048, 0.105, n) * centerDark,
        THREE.MathUtils.lerp(0.032, 0.068, n) * centerDark
      );
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Populate 7,600 ground grass blades in organic natural clumps
  const groundGrassCount = 7600;
  useEffect(() => {
    if (!groundGrassRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const seeds = new Float32Array(groundGrassCount);

    for (let i = 0; i < groundGrassCount; i++) {
      // Cluster loosely into natural meadow tufts
      const isClump = i % 3 !== 0;
      const gx = (Math.random() - 0.5) * 19.5;
      const gz = 3.2 - Math.pow(Math.random(), 0.72) * 10.5;
      const ox = isClump ? (Math.random() - 0.5) * 0.18 : 0;
      const oz = isClump ? (Math.random() - 0.5) * 0.18 : 0;
      const gy = getGardenHeight(gx + ox, gz + oz) - 0.04;

      dummy.position.set(gx + ox, gy, gz + oz);
      dummy.rotation.set(
        (Math.random() - 0.5) * 0.22,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.24
      );
      dummy.scale.set(0.72 + Math.random() * 0.75, 0.65 + Math.random() * 1.18, 1);
      dummy.updateMatrix();
      groundGrassRef.current.setMatrixAt(i, dummy.matrix);

      const p = Math.random();
      if (p < 0.62) color.setRGB(0.03 + Math.random() * 0.04, 0.13 + Math.random() * 0.10, 0.08 + Math.random() * 0.06);
      else color.setRGB(0.06 + Math.random() * 0.05, 0.19 + Math.random() * 0.12, 0.12 + Math.random() * 0.07);
      groundGrassRef.current.setColorAt(i, color);
      seeds[i] = Math.random();
    }

    bladeGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    groundGrassRef.current.instanceMatrix.needsUpdate = true;
    if (groundGrassRef.current.instanceColor) groundGrassRef.current.instanceColor.needsUpdate = true;
  }, [bladeGeo]);

  // Populate 8,200 lush wind-swept grass blades across the FULL-SCREEN aerial grassland backdrop
  // framing the entire Heart & Portrait inside the living garden!
  const backdropGrassCount = 8200;
  const backdropBladeGeo = useMemo(() => createRealisticBladeGeometry(), []);
  useEffect(() => {
    if (!backdropGrassRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const seeds = new Float32Array(backdropGrassCount);

    for (let i = 0; i < backdropGrassCount; i++) {
      const bx = (Math.random() - 0.5) * 17.5;
      const by = (Math.random() - 0.5) * 10.2;
      const bz = Math.sin(bx * 0.55) * Math.cos(by * 0.6) * 0.28 - (bx * bx) * 0.012 - (by * by) * 0.014;

      dummy.position.set(bx, by - 0.14, bz + 0.05);
      // Blades angle naturally outward/upward like viewing a plush rolling grass lawn from above!
      dummy.rotation.set(
        0.55 + (Math.random() - 0.5) * 0.42,
        (Math.random() - 0.5) * 0.85,
        (Math.random() - 0.5) * 1.15
      );
      const s = 0.68 + Math.random() * 1.15;
      dummy.scale.set(0.85 + Math.random() * 0.72, s, 1);
      dummy.updateMatrix();
      backdropGrassRef.current.setMatrixAt(i, dummy.matrix);

      // Subtle darker vignette around center so the luminous floral Heart & Portrait pop clearly!
      const centerDist = Math.sqrt(bx * bx * 0.14 + by * by * 0.18);
      const shade = THREE.MathUtils.lerp(0.68, 1.18, THREE.MathUtils.clamp(centerDist, 0, 1));
      const p = Math.random();
      if (p < 0.6) color.setRGB((0.03 + Math.random() * 0.04) * shade, (0.14 + Math.random() * 0.10) * shade, (0.09 + Math.random() * 0.06) * shade);
      else color.setRGB((0.06 + Math.random() * 0.05) * shade, (0.20 + Math.random() * 0.12) * shade, (0.12 + Math.random() * 0.08) * shade);
      backdropGrassRef.current.setColorAt(i, color);
      seeds[i] = Math.random();
    }

    backdropBladeGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    backdropGrassRef.current.instanceMatrix.needsUpdate = true;
    if (backdropGrassRef.current.instanceColor) backdropGrassRef.current.instanceColor.needsUpdate = true;
  }, [backdropBladeGeo]);

  // Scattered wild blossoms nestling around the outer grass margins of Heart & Portrait
  // so it unmistakably reads as ONE continuous lush garden meadow!
  const wildBlossoms = useMemo(() => {
    const items = [];
    for (let i = 0; i < 64; i++) {
      const angle = (i / 64) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const rx = 2.45 + Math.random() * 2.45;
      const ry = 1.65 + Math.random() * 1.65;
      const x = Math.cos(angle) * rx;
      const y = Math.sin(angle) * ry;
      items.push({
        x,
        y,
        z: 0.06 + Math.random() * 0.12,
        s: 0.22 + Math.random() * 0.34,
        rot: Math.random() * Math.PI * 2,
        tex: i % 6,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return items;
  }, []);

  const groundUniforms = useMemo(() => ({
    uTime: { value: 0 },
    uBreeze: { value: 0.72 },
    uFieldMode: { value: 0.0 },
    uOpacity: { value: 1.0 },
    uFirefly: { value: 0.28 },
    uMoodDark: { value: 0.78 },
  }), []);

  const backdropUniforms = useMemo(() => ({
    uTime: { value: 0 },
    uBreeze: { value: 0.78 },
    uFieldMode: { value: 1.0 },
    uOpacity: { value: 0.0 },
    uFirefly: { value: 0.4 },
    uMoodDark: { value: 0.80 },
  }), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Ground meadow fades softly ONLY as the upper aerial grassland smoothly takes over behind Heart/Portrait
    const aerialBlend = THREE.MathUtils.smoothstep(storyState.gardenToHeart, 0.08, 0.78);
    const groundFade = 1.0 - aerialBlend * 0.88;

    if (terrainMatRef.current) {
      terrainMatRef.current.opacity = groundFade;
      terrainMatRef.current.visible = groundFade > 0.02;
    }

    if (groundGrassMatRef.current) {
      const u = groundGrassMatRef.current.uniforms;
      u.uTime.value = t;
      u.uBreeze.value = storyState.breezeStrength;
      u.uOpacity.value = groundFade;
      u.uFirefly.value = storyState.fireflyIntensity;
    }
    if (groundGrassRef.current) groundGrassRef.current.visible = groundFade > 0.02;

    // Seamless upper aerial wind-swept grassland field behind Heart & Portrait!
    if (backdropGroupRef.current) {
      backdropGroupRef.current.visible = aerialBlend > 0.01;
    }
    if (backdropGroundMatRef.current) {
      backdropGroundMatRef.current.opacity = aerialBlend;
    }
    if (backdropGrassMatRef.current) {
      const u = backdropGrassMatRef.current.uniforms;
      u.uTime.value = t;
      u.uBreeze.value = Math.max(0.68, storyState.breezeStrength);
      u.uOpacity.value = aerialBlend;
      u.uFirefly.value = storyState.fireflyIntensity * 0.85;
    }

    if (wildFlowerGroupRef.current && heroTextures) {
      wildFlowerGroupRef.current.visible = aerialBlend > 0.02;
      const kids = wildFlowerGroupRef.current.children;
      for (let i = 0; i < kids.length; i++) {
        const wf = wildBlossoms[i];
        const m = kids[i];
        // Wildflowers ripple subtly in sync with the meadow wind!
        const gust = Math.sin((wf.x * 0.86 + wf.y * 0.5) * 0.68 - t * 1.65) * 0.045;
        m.position.x = wf.x + gust;
        m.position.y = wf.y + gust * 0.35;
        m.material.opacity = aerialBlend * 0.72;
      }
    }

    mistRefs.current.forEach((m, i) => {
      if (!m) return;
      m.position.x = (i - 1.5) * 2.5 + Math.sin(t * 0.14 + i * 1.9) * 0.55;
      m.material.opacity = storyState.morningMist * (0.09 + (i % 2) * 0.03);
    });
  });

  return (
    <group>
      {/* 1. Ground Rolling Moonlit Meadow (Scenes 1-3) */}
      <mesh geometry={terrainGeo}>
        <meshStandardMaterial
          ref={terrainMatRef}
          vertexColors
          roughness={0.96}
          metalness={0.02}
          transparent
          opacity={1}
        />
      </mesh>

      <instancedMesh ref={groundGrassRef} args={[bladeGeo, undefined, groundGrassCount]} frustumCulled={false}>
        <shaderMaterial
          ref={groundGrassMatRef}
          side={THREE.DoubleSide}
          transparent
          uniforms={groundUniforms}
          vertexShader={grassVertexShader}
          fragmentShader={grassFragmentShader}
        />
      </instancedMesh>

      {/* 2. Continuous Aerial Wind-Swept Grassland Meadow framing the Heart & Portrait (Scenes 4-5) */}
      <group ref={backdropGroupRef} position={[0, 0, -0.95]} visible={false}>
        <mesh geometry={backdropPlaneGeo}>
          <meshStandardMaterial
            ref={backdropGroundMatRef}
            vertexColors
            roughness={0.96}
            metalness={0.02}
            transparent
            opacity={0}
          />
        </mesh>

        <instancedMesh ref={backdropGrassRef} args={[backdropBladeGeo, undefined, backdropGrassCount]} frustumCulled={false}>
          <shaderMaterial
            ref={backdropGrassMatRef}
            side={THREE.DoubleSide}
            transparent
            uniforms={backdropUniforms}
            vertexShader={grassVertexShader}
            fragmentShader={grassFragmentShader}
          />
        </instancedMesh>

        {/* Scattered ambient moonlit garden wildflowers nestled around the Heart & Portrait grass margins */}
        {heroTextures && (
          <group ref={wildFlowerGroupRef}>
            {wildBlossoms.map((wf, i) => (
              <mesh key={i} position={[wf.x, wf.y, wf.z]} rotation={[0, 0, wf.rot]} scale={wf.s}>
                <planeGeometry args={[1, 1]} />
                <meshBasicMaterial
                  map={heroTextures[wf.tex % heroTextures.length]}
                  color="#9eb0b8"
                  transparent
                  opacity={0}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* Soft subtle moonlit dew mist skimming over the grass */}
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => { mistRefs.current[i] = el; }}
          position={[(i - 1.5) * 2.5, -0.72 + (i % 2) * 0.22, -3.4 - i * 0.45]}
          scale={[5.6, 1.75, 1]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={mistTex}
            color="#4a6382"
            transparent
            opacity={0.08}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
