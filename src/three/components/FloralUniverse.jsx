import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { floralVertexShader, floralFragmentShader } from '../shaders/petalPortraitShader';
import { createGlowTexture } from '../../utils/floralTextures';
import { storyState } from '../../state/storyState';

/**
 * The centerpiece 18,000-flower GPU-animated universe powered by our PHOTOREALISTIC
 * botanical flower atlas (pastel rose, white daisy, ruffled peony, lavender peony,
 * dew-kissed sapphire blue rose, and golden glowing blossom).
 */
export function FloralUniverse({ data, floralAtlas }) {
  const matRef = useRef();
  const underlayMatRef = useRef();
  const auraMatRef = useRef();
  const heartGlowMatRef = useRef();

  const glowTex = useMemo(() => createGlowTexture(), []);

  const geometry = useMemo(() => {
    if (!data) return null;
    const base = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.attributes.position = base.attributes.position;
    geo.attributes.uv = base.attributes.uv;
    geo.instanceCount = data.count;

    geo.setAttribute('aGardenPos', new THREE.InstancedBufferAttribute(data.gardenPos, 3));
    geo.setAttribute('aHeartPos', new THREE.InstancedBufferAttribute(data.heartPos, 3));
    geo.setAttribute('aPortraitPos', new THREE.InstancedBufferAttribute(data.portraitPos, 3));

    geo.setAttribute('aGardenColor', new THREE.InstancedBufferAttribute(data.gardenColor, 3));
    geo.setAttribute('aHeartColor', new THREE.InstancedBufferAttribute(data.heartColor, 3));
    geo.setAttribute('aPortraitColor', new THREE.InstancedBufferAttribute(data.portraitColor, 3));

    geo.setAttribute('aScales', new THREE.InstancedBufferAttribute(data.scales, 3));
    geo.setAttribute('aMeta', new THREE.InstancedBufferAttribute(data.meta, 4));
    base.dispose();
    return geo;
  }, [data]);

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  const uniforms = useMemo(() => ({
    uAtlas: { value: floralAtlas },
    uTime: { value: 0 },
    uBloom: { value: 0.35 },
    uBreeze: { value: 0.52 },
    uFireflyIntensity: { value: 0.28 },
    uGardenToHeart: { value: 0 },
    uHeartPulse: { value: 0 },
    uHeartToPortrait: { value: 0 },
    uVortexSwirl: { value: 0 },
    uPortraitClarity: { value: 0 },
  }), [floralAtlas]);

  useEffect(() => {
    if (matRef.current && floralAtlas) {
      matRef.current.uniforms.uAtlas.value = floralAtlas;
    }
  }, [floralAtlas]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (matRef.current) {
      const u = matRef.current.uniforms;
      u.uTime.value = t;
      u.uBloom.value = storyState.bloomProgress;
      u.uBreeze.value = storyState.breezeStrength;
      u.uFireflyIntensity.value = storyState.fireflyIntensity;
      u.uGardenToHeart.value = storyState.gardenToHeart;
      u.uHeartPulse.value = storyState.heartPulse;
      u.uHeartToPortrait.value = storyState.heartToPortrait;
      u.uVortexSwirl.value = storyState.vortexSwirl;
      u.uPortraitClarity.value = storyState.portraitClarity;
    }

    // Floral-palette tinted underlay glaze sits directly behind the 18,000 living petals
    // Guarantees razor-sharp facial recognition while remaining 100% in the colors of the flowers!
    if (underlayMatRef.current) {
      const clarity = storyState.portraitClarity;
      underlayMatRef.current.opacity = clarity * 0.78;
      underlayMatRef.current.visible = clarity > 0.01;
    }

    if (auraMatRef.current) {
      const h = storyState.portraitHalo;
      auraMatRef.current.opacity = h * (0.16 + 0.04 * Math.sin(t * 1.4));
      auraMatRef.current.visible = h > 0.01;
    }

    if (heartGlowMatRef.current) {
      const hg = storyState.gardenToHeart * (1.0 - storyState.heartToPortrait);
      heartGlowMatRef.current.opacity = hg * (0.20 + storyState.heartPulse * 0.08);
      heartGlowMatRef.current.visible = hg > 0.01;
    }
  });

  if (!data || !geometry || !floralAtlas) return null;

  return (
    <group>
      {/* Romantic soft aura behind the sculpted 3D floral heart */}
      <mesh position={[0, 0.08, -0.72]} scale={[5.0, 4.6, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          ref={heartGlowMatRef}
          map={glowTex}
          color="#ff6ea8"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Luminous floral halo behind the completed portrait */}
      <mesh position={[0, 0.02, -0.58]} scale={[data.portraitWorldW * 1.8, data.portraitWorldH * 1.48, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          ref={auraMatRef}
          map={glowTex}
          color="#ff99cc"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Clear floral-palette portrait glaze behind the living flower petals */}
      <mesh position={[0, 0.02, -0.05]}>
        <planeGeometry args={[data.portraitWorldW, data.portraitWorldH]} />
        <meshBasicMaterial
          ref={underlayMatRef}
          map={data.portraitTexture}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      {/* 18,000+ GPU-animated photorealistic blossoms & mosaic flowers */}
      <mesh geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          ref={matRef}
          uniforms={uniforms}
          vertexShader={floralVertexShader}
          fragmentShader={floralFragmentShader}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
