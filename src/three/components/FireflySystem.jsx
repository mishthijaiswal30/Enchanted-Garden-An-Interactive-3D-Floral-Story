import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getGardenHeight } from '../../utils/portraitSampler';
import { createGlowTexture } from '../../utils/floralTextures';
import { storyState } from '../../state/storyState';

/**
 * 160 magical golden fireflies with organic harmonic drift paths,
 * soft glowing light trails (multi-echo tail dots), varying brightness pulses,
 * and 4 warm point lights illuminating nearby petals in Scene 3!
 */
export function FireflySystem({ count = 160 }) {
  const trailPointsRef = useRef();
  const matRef = useRef();
  const lightRefs = useRef([]);

  const glowTex = useMemo(() => createGlowTexture(), []);

  // 4 tail echoes behind each firefly for silky organic light trails!
  const trailLength = 5;
  const totalPoints = count * trailLength;

  const { agents, geometry, positions, alphas, sizes } = useMemo(() => {
    const list = [];
    for (let i = 0; i < count; i++) {
      const bx = (Math.random() - 0.5) * 7.6;
      const bz = 2.1 - Math.random() * 6.0;
      const by = getGardenHeight(bx, bz) + 0.25 + Math.random() * 1.95;
      list.push({
        bx,
        by,
        bz,
        ampX: 0.35 + Math.random() * 0.95,
        ampY: 0.18 + Math.random() * 0.58,
        ampZ: 0.25 + Math.random() * 0.85,
        freqX: 0.32 + Math.random() * 0.55,
        freqY: 0.45 + Math.random() * 0.72,
        freqZ: 0.28 + Math.random() * 0.52,
        phase: Math.random() * Math.PI * 2,
        pulseFreq: 1.2 + Math.random() * 2.4,
        pulsePhase: Math.random() * Math.PI * 2,
        baseSize: 0.55 + Math.random() * 0.95,
        orbitAngle: (i / count) * Math.PI * 2,
        orbitRadius: 1.85 + Math.random() * 1.55,
        orbitY: (Math.random() - 0.5) * 2.6,
      });
    }

    const posArr = new Float32Array(totalPoints * 3);
    const alphaArr = new Float32Array(totalPoints);
    const sizeArr = new Float32Array(totalPoints);
    const colorArr = new Float32Array(totalPoints * 3);

    for (let i = 0; i < count; i++) {
      const isWarmAmber = Math.random() < 0.72;
      for (let k = 0; k < trailLength; k++) {
        const idx = i * trailLength + k;
        colorArr[idx * 3] = isWarmAmber ? 1.0 : 0.96;
        colorArr[idx * 3 + 1] = isWarmAmber ? 0.86 : 0.96;
        colorArr[idx * 3 + 2] = isWarmAmber ? 0.38 : 0.62;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colorArr, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphaArr, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizeArr, 1));

    return { agents: list, geometry: geo, positions: posArr, alphas: alphaArr, sizes: sizeArr };
  }, [count, totalPoints]);

  const shader = useMemo(() => ({
    uniforms: {
      uMap: { value: glowTex },
      uGlobalOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aAlpha;
      attribute float aSize;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vAlpha = aAlpha;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (165.0 / max(-mvPos.z, 1.0)), 1.5, 42.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uGlobalOpacity;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float a = tex.a * vAlpha * uGlobalOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor * (1.15 + tex.r * 0.45), a);
      }
    `,
  }), [glowTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const intensity = storyState.fireflyIntensity;
    const spread = storyState.fireflySpread;
    const toOrbit = storyState.gardenToHeart;

    if (trailPointsRef.current) {
      trailPointsRef.current.visible = intensity > 0.01;
    }
    if (!matRef.current || intensity <= 0.01) return;

    matRef.current.uniforms.uGlobalOpacity.value = intensity;

    for (let i = 0; i < count; i++) {
      const f = agents[i];
      const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * f.pulseFreq + f.pulsePhase), 1.7);

      for (let k = 0; k < trailLength; k++) {
        const tk = t - k * 0.11;
        // Organic garden meandering flight path
        const gx = f.bx * spread + Math.sin(tk * f.freqX + f.phase) * f.ampX + Math.sin(tk * 0.21 + f.phase * 1.7) * 0.3;
        const gy = f.by + Math.sin(tk * f.freqY + f.phase * 1.3) * f.ampY;
        const gz = f.bz + Math.cos(tk * f.freqZ + f.phase * 0.9) * f.ampZ;

        // Graceful halo orbit around the floral heart & portrait!
        const oa = f.orbitAngle + tk * (0.22 + (i % 5) * 0.04);
        const ox = Math.cos(oa) * f.orbitRadius;
        const oy = f.orbitY + Math.sin(oa * 2.0 + f.phase) * 0.42;
        const oz = Math.sin(oa) * 0.9 + 0.35;

        const idx = i * trailLength + k;
        positions[idx * 3] = THREE.MathUtils.lerp(gx, ox, toOrbit);
        positions[idx * 3 + 1] = THREE.MathUtils.lerp(gy, oy, toOrbit);
        positions[idx * 3 + 2] = THREE.MathUtils.lerp(gz, oz, toOrbit);

        const tailFade = k === 0 ? 1.0 : Math.pow(0.58, k) * 0.65;
        alphas[idx] = pulse * tailFade;
        sizes[idx] = f.baseSize * (k === 0 ? 1.15 : 0.72 - k * 0.09) * (0.85 + 0.25 * pulse);
      }
    }

    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aAlpha.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;

    // Move 4 warm golden point lights softly among the meadow blooms to illuminate nearby petals
    lightRefs.current.forEach((light, li) => {
      if (!light) return;
      const a = t * 0.45 + li * (Math.PI / 2);
      light.position.set(
        Math.cos(a) * 2.1,
        -0.45 + Math.sin(t * 0.8 + li) * 0.38,
        Math.sin(a) * 1.4 + 0.35
      );
      light.intensity = intensity * (1.0 - toOrbit * 0.65) * 1.1;
    });
  });

  return (
    <group>
      <points ref={trailPointsRef} geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          ref={matRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexColors
          {...shader}
        />
      </points>

      {[0, 1, 2, 3].map((i) => (
        <pointLight
          key={i}
          ref={(el) => { lightRefs.current[i] = el; }}
          color="#ffcf6b"
          distance={4.2}
          decay={2}
          intensity={0}
        />
      ))}
    </group>
  );
}
