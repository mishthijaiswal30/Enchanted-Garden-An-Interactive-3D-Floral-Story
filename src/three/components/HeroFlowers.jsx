import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getGardenHeight } from '../../utils/portraitSampler';
import { createGlowTexture } from '../../utils/floralTextures';
import { storyState } from '../../state/storyState';

/**
 * Hero close-up botanical flowers for the Moonlit Night Garden!
 * Mounted on slender dark-emerald 3D curved stems with glistening leaves
 * and soft moonlight bloom halos, displaying our photorealistic rose,
 * Shasta daisy, ruffled peony, lavender peony, sapphire blue rose, and golden lily!
 */
export function HeroFlowers({ heroTextures }) {
  const groupRef = useRef();
  const stemRefs = useRef([]);
  const glowTex = useMemo(() => createGlowTexture(), []);

  const leafGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.16, 0.34, 4, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i) + 0.17;
      const t = THREE.MathUtils.clamp(y / 0.34, 0, 1);
      pos.setXYZ(i, x * Math.sin(t * Math.PI) * 1.15, y, -t * t * 0.08 + (x * x) * 1.4);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const flowers = useMemo(() => {
    const glowColors = ['#ffd4e6', '#eef6ff', '#ff9ec8', '#d5b0ff', '#a8d6ff', '#ffe299'];
    const layout = [
      // Foreground vista — hero blooms framing bottom & sides dramatically!
      { x: -2.65, z: 1.58, s: 1.05, h: 0.78, tex: 1, glow: 1 },
      { x: -1.85, z: 1.88, s: 0.92, h: 0.62, tex: 0, glow: 0 },
      { x: -0.98, z: 2.04, s: 0.76, h: 0.48, tex: 4, glow: 4 },
      { x: 0.85, z: 1.98, s: 0.86, h: 0.56, tex: 2, glow: 2 },
      { x: 1.82, z: 1.75, s: 1.02, h: 0.74, tex: 1, glow: 1 },
      { x: 2.72, z: 1.45, s: 1.08, h: 0.86, tex: 5, glow: 5 },

      // Midground garden lush clusters
      { x: -3.25, z: 0.42, s: 1.02, h: 0.92, tex: 3, glow: 3 },
      { x: -2.18, z: 0.58, s: 0.96, h: 0.76, tex: 2, glow: 2 },
      { x: -1.18, z: 0.85, s: 0.84, h: 0.64, tex: 1, glow: 1 },
      { x: -0.15, z: 1.05, s: 0.94, h: 0.66, tex: 0, glow: 0 },
      { x: 0.92, z: 0.78, s: 0.92, h: 0.72, tex: 4, glow: 4 },
      { x: 1.96, z: 0.46, s: 0.98, h: 0.82, tex: 0, glow: 0 },
      { x: 3.18, z: 0.28, s: 1.04, h: 0.94, tex: 1, glow: 1 },

      // Rear glowing silhouettes
      { x: -2.65, z: -0.58, s: 1.05, h: 1.05, tex: 4, glow: 4 },
      { x: -1.48, z: -0.42, s: 0.92, h: 0.90, tex: 5, glow: 5 },
      { x: 0.08, z: -0.35, s: 0.96, h: 0.88, tex: 3, glow: 3 },
      { x: 1.42, z: -0.52, s: 0.98, h: 0.96, tex: 2, glow: 2 },
      { x: 2.58, z: -0.78, s: 1.08, h: 1.12, tex: 0, glow: 0 },
    ];
    return layout.map((f, idx) => ({
      ...f,
      y: getGardenHeight(f.x, f.z),
      glowColor: glowColors[f.glow],
      phase: idx * 1.19,
      tiltZ: ((idx % 2 === 0 ? 1 : -1) * 0.07),
    }));
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const fade = storyState.heroFlowersFade;
    if (!groupRef.current) return;
    groupRef.current.visible = fade > 0.01;
    if (fade <= 0.01) return;

    const breeze = storyState.breezeStrength;
    const bloom = storyState.bloomProgress;

    flowers.forEach((f, idx) => {
      const stem = stemRefs.current[idx];
      if (!stem) return;
      const sway = Math.sin(t * (1.0 + (idx % 4) * 0.14) + f.phase) * (0.04 + breeze * 0.07);
      stem.rotation.z = f.tiltZ + sway;
      stem.rotation.x = Math.cos(t * 0.82 + f.phase) * (0.025 + breeze * 0.035);
      const localBloom = THREE.MathUtils.smoothstep(bloom, (idx % 6) * 0.06, (idx % 6) * 0.06 + 0.58);
      stem.scale.setScalar(f.s * fade * THREE.MathUtils.lerp(0.65, 1.0, localBloom));
    });
  });

  if (!heroTextures || heroTextures.length === 0) return null;

  return (
    <group ref={groupRef}>
      {flowers.map((f, idx) => (
        <group
          key={idx}
          ref={(el) => { stemRefs.current[idx] = el; }}
          position={[f.x, f.y - 0.05, f.z]}
        >
          {/* Slender dark-emerald stem */}
          <mesh position={[0, f.h * 0.5, 0]}>
            <cylinderGeometry args={[0.014, 0.024, f.h, 7]} />
            <meshStandardMaterial color="#183d2e" roughness={0.85} />
          </mesh>

          {/* Pair of glistening moonlit leaves */}
          <mesh geometry={leafGeo} position={[0, f.h * 0.34, 0]} rotation={[1.05, 0.8 + idx, 0.2]}>
            <meshStandardMaterial color="#1e4d38" roughness={0.72} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={leafGeo} position={[0, f.h * 0.24, 0]} rotation={[1.12, -2.1 + idx, -0.15]} scale={0.88}>
            <meshStandardMaterial color="#163c2d" roughness={0.72} side={THREE.DoubleSide} />
          </mesh>

          {/* Subtle soft moonlight halo behind the blossom */}
          <mesh position={[0, f.h, -0.05]} scale={1.08}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={glowTex}
              color={f.glowColor}
              transparent
              opacity={0.12}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* Photorealistic macro flower head shaded gently for moody night */}
          <mesh position={[0, f.h, 0.02]} rotation={[-0.22, 0, idx * 0.65]} scale={0.84}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={heroTextures[f.tex % heroTextures.length]}
              color="#b5bece"
              transparent
              opacity={0.94}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
