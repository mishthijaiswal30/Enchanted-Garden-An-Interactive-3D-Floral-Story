import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EnchantedSky } from './EnchantedSky';
import { GardenTerrain } from './GardenTerrain';
import { HeroFlowers } from './HeroFlowers';
import { FloralUniverse } from './FloralUniverse';
import { FireflySystem } from './FireflySystem';
import { ButterflySwarm } from './ButterflySwarm';
import { FloatingParticles } from './FloatingParticles';
import { storyState } from '../../state/storyState';

/**
 * Full-screen velvet NIGHT enchanted garden universe rendered directly across the entire viewport.
 * Automatically adjusts camera pullback slightly on tall/portrait mobile viewports so the heart
 * and portrait stay perfectly framed without cropping.
 */
export function CardSceneContent({ floralData, spriteAssets }) {
  const rimLightRef = useRef();
  const cursorLightRef = useRef();
  const { size } = useThree();

  useFrame((state, delta) => {
    const cam = state.camera;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // Smooth pointer / touch / gyroscope interpolation directly in full-screen scene
    const targetPX = THREE.MathUtils.clamp(storyState.pointerX + storyState.gyroX, -1, 1);
    const targetPY = THREE.MathUtils.clamp(storyState.pointerY + storyState.gyroY, -1, 1);
    storyState.smoothPointerX = THREE.MathUtils.lerp(storyState.smoothPointerX, targetPX, 1 - Math.exp(-dt * 4.2));
    storyState.smoothPointerY = THREE.MathUtils.lerp(storyState.smoothPointerY, targetPY, 1 - Math.exp(-dt * 4.2));

    const px = storyState.smoothPointerX;
    const py = storyState.smoothPointerY;

    // Gentle responsive pullback for narrow portrait screens so heart & portrait always fit cleanly
    const aspect = size.width / Math.max(1, size.height);
    const aspectPullback = aspect < 1.0 ? (1.0 - aspect) * 4.6 : 0;

    const targetX = storyState.camPosX + px * 0.58 + Math.sin(t * 0.24) * 0.08;
    const targetY = storyState.camPosY + py * 0.34 + Math.cos(t * 0.22) * 0.06;
    const targetZ = storyState.camPosZ + aspectPullback;

    cam.position.x = THREE.MathUtils.lerp(cam.position.x, targetX, 0.075);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, targetY, 0.075);
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, targetZ, 0.075);
    cam.lookAt(
      storyState.camLookX + px * 0.14,
      storyState.camLookY + py * 0.08,
      storyState.camLookZ
    );

    if (rimLightRef.current) {
      rimLightRef.current.intensity = 0.44 + storyState.fireflyIntensity * 0.22 + storyState.portraitHalo * 0.24;
    }

    if (cursorLightRef.current) {
      cursorLightRef.current.position.set(px * 3.2, py * 2.2 + 0.5, 2.8);
      cursorLightRef.current.intensity = 0.26;
    }
  });

  return (
    <>
      <color attach="background" args={['#04060f']} />

      {/* Darker, moodier silver moonlit lighting rig */}
      <hemisphereLight args={['#5e7bb8', '#081812', 0.48]} />
      <directionalLight position={[3.2, 4.4, 2.5]} intensity={0.78} color="#a4bee8" />
      <pointLight ref={rimLightRef} position={[-2.8, 1.8, -1.8]} intensity={0.52} color="#b480e0" distance={11} />
      <pointLight ref={cursorLightRef} position={[0, 0.5, 2.8]} intensity={0.26} color="#f5d0e4" distance={8} />

      <EnchantedSky />
      <GardenTerrain heroTextures={spriteAssets?.heroTextures} />
      <HeroFlowers heroTextures={spriteAssets?.heroTextures} />
      <FloralUniverse data={floralData} floralAtlas={spriteAssets?.floralAtlas} />
      <FireflySystem count={170} />
      <ButterflySwarm count={68} butterflyTextures={spriteAssets?.butterflyTextures} />
      <FloatingParticles
        count={140}
        spreadX={10.5}
        spreadY={5.8}
        spreadZ={5.0}
        mode="inner"
        petalTex={spriteAssets?.heroTextures?.[0] || null}
      />
    </>
  );
}
