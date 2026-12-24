import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createGlowTexture } from '../../utils/floralTextures';
import { storyState } from '../../state/storyState';

/**
 * Dreamy moonlit ambient sparkles, floating bokeh dew drops, and delicate drifting petals.
 */
export function FloatingParticles({
  count = 120,
  spreadX = 7.4,
  spreadY = 4.6,
  spreadZ = 4.2,
  mode = 'inner',
  petalTex = null,
}) {
  const dustRef = useRef();
  const petalsRef = useRef();
  const glowTex = useMemo(() => createGlowTexture(), []);

  const { dustGeo, dustSeeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);

    const palette = [
      [0.82, 0.90, 1.00], // moonlit silver-blue
      [1.00, 0.80, 0.92], // soft rose pearl
      [0.84, 0.72, 1.00], // amethyst lavender
      [1.00, 0.88, 0.56], // golden firefly spark
    ];

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spreadX;
      pos[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
      const c = palette[i % palette.length];
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
      seeds[i * 3] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 1] = 0.25 + Math.random() * 0.65;
      seeds[i * 3 + 2] = 0.5 + Math.random() * 0.9;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { dustGeo: geo, dustSeeds: seeds };
  }, [count, spreadX, spreadY, spreadZ]);

  const petalCount = petalTex ? (mode === 'inner' ? 28 : 14) : 0;
  const petalMeta = useMemo(() => (
    Array.from({ length: petalCount }).map((_, i) => ({
      x: (Math.random() - 0.5) * spreadX,
      y: (Math.random() - 0.5) * spreadY,
      z: (Math.random() - 0.5) * spreadZ,
      speed: 0.12 + Math.random() * 0.18,
      sway: 0.35 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      scale: 0.10 + Math.random() * 0.11,
      tint: i % 3 === 0 ? '#ffc7e0' : i % 3 === 1 ? '#e8f0ff' : '#dfc2ff',
    }))
  ), [petalCount, spreadX, spreadY, spreadZ]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (dustRef.current) {
      const p = dustGeo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const ph = dustSeeds[i * 3];
        const sp = dustSeeds[i * 3 + 1];
        p[i * 3] += Math.sin(t * 0.35 * sp + ph) * 0.0018;
        p[i * 3 + 1] += 0.0016 * sp;
        if (p[i * 3 + 1] > spreadY * 0.5) p[i * 3 + 1] = -spreadY * 0.5;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }

    if (petalsRef.current) {
      const kids = petalsRef.current.children;
      for (let i = 0; i < kids.length; i++) {
        const pm = petalMeta[i];
        const m = kids[i];
        const y = ((pm.y - t * pm.speed) % spreadY + spreadY) % spreadY - spreadY * 0.5;
        m.position.set(
          pm.x + Math.sin(t * 0.58 + pm.phase) * pm.sway,
          y,
          pm.z + Math.cos(t * 0.44 + pm.phase) * 0.35
        );
        m.rotation.set(t * 0.42 + pm.phase, t * 0.58 + pm.phase, Math.sin(t + pm.phase) * 0.55);
        m.scale.setScalar(pm.scale * (mode === 'outer' ? 1.15 : 1.0));
        m.material.opacity = mode === 'outer' ? 0.48 : 0.62 * (1.0 - storyState.portraitClarity * 0.38);
      }
    }
  });

  return (
    <group>
      <points ref={dustRef} geometry={dustGeo}>
        <pointsMaterial
          map={glowTex}
          size={mode === 'outer' ? 0.14 : 0.12}
          vertexColors
          transparent
          opacity={mode === 'outer' ? 0.62 : 0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {petalTex && (
        <group ref={petalsRef}>
          {petalMeta.map((pm, i) => (
            <mesh key={i}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={petalTex}
                color={pm.tint}
                transparent
                opacity={0.58}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
