import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getGardenHeight } from '../../utils/portraitSampler';
import { storyState } from '../../state/storyState';

/**
 * 68 delicate articulated 3D butterflies powered by our photorealistic glowing
 * stained-glass veined butterfly wings (rose-magenta/gold, morpho sapphire/cyan,
 * moonlit pearl-white, and amethyst-violet!).
 */
export function ButterflySwarm({ count = 68, butterflyTextures }) {
  const groupRef = useRef();
  const bodyRefs = useRef([]);
  const leftWingRefs = useRef([]);
  const rightWingRefs = useRef([]);

  const wingGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.28, 0.42);
    // Anchor centerline exactly along x = 0 so both wings hinge seamlessly!
    geo.translate(0.14, 0, 0);
    return geo;
  }, []);

  const agents = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const hx = (Math.random() - 0.5) * 6.6;
      const hz = 1.6 - Math.random() * 4.6;
      const perchY = getGardenHeight(hx, hz) + 0.38 + Math.random() * 0.25;
      arr.push({
        variant: i % 4,
        scale: 0.55 + Math.random() * 0.78,
        homeX: hx,
        homeY: perchY + 0.45 + Math.random() * 1.5,
        homeZ: hz,
        perchY,
        canPerch: i % 5 === 0,
        ampX: 0.75 + Math.random() * 1.5,
        ampY: 0.28 + Math.random() * 0.68,
        ampZ: 0.48 + Math.random() * 1.0,
        speed: 0.36 + Math.random() * 0.50,
        flapSpeed: 8.5 + Math.random() * 6.5,
        phase: Math.random() * Math.PI * 2,
        heartAngle: (i / count) * Math.PI * 2,
        heartRadius: 2.0 + Math.random() * 1.38,
        heartYOffset: (Math.random() - 0.5) * 2.25,
        portX: side * (1.78 + Math.random() * 1.32),
        portY: (Math.random() - 0.5) * 3.15,
        portZ: 0.2 + Math.random() * 0.85,
      });
    }
    return arr;
  }, [count]);

  const prevPos = useMemo(() => agents.map(() => new THREE.Vector3()), [agents]);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const intensity = storyState.butterflyIntensity;
    if (!groupRef.current) return;
    groupRef.current.visible = intensity > 0.01;
    if (intensity <= 0.01) return;

    const toHeart = storyState.gardenToHeart;
    const toPortrait = storyState.heartToPortrait;
    const vortex = storyState.butterflyVortex;

    for (let i = 0; i < count; i++) {
      const b = agents[i];
      const body = bodyRefs.current[i];
      if (!body) continue;

      const perchWave = b.canPerch && toHeart < 0.2
        ? THREE.MathUtils.smoothstep(Math.sin(t * 0.34 + b.phase), 0.58, 0.94)
        : 0;

      const gt = t * b.speed + b.phase;
      const gx = b.homeX + Math.sin(gt) * b.ampX;
      const gy = THREE.MathUtils.lerp(b.homeY + Math.sin(gt * 1.7) * b.ampY, b.perchY, perchWave);
      const gz = b.homeZ + Math.cos(gt * 0.85) * b.ampZ;

      const ha = b.heartAngle + t * (0.28 + (i % 4) * 0.05);
      const hx = Math.cos(ha) * b.heartRadius;
      const hy = b.heartYOffset * 0.85 + Math.sin(ha * 2.0 + b.phase) * 0.38 + 0.08;
      const hz = Math.sin(ha) * 0.95 + 0.45;

      const px = b.portX + Math.sin(gt * 0.72) * 0.28;
      const py = b.portY + Math.cos(gt * 0.92) * 0.32;
      const pz = b.portZ + Math.sin(gt * 0.55) * 0.22;

      let x = THREE.MathUtils.lerp(gx, hx, toHeart);
      let y = THREE.MathUtils.lerp(gy, hy, toHeart);
      let z = THREE.MathUtils.lerp(gz, hz, toHeart);

      x = THREE.MathUtils.lerp(x, px, toPortrait);
      y = THREE.MathUtils.lerp(y, py, toPortrait);
      z = THREE.MathUtils.lerp(z, pz, toPortrait);

      if (vortex > 0.01) {
        const va = b.heartAngle + t * 2.1;
        const vr = 1.45 + vortex * 1.45;
        x = THREE.MathUtils.lerp(x, Math.cos(va) * vr, vortex * 0.75);
        y = THREE.MathUtils.lerp(y, Math.sin(va * 1.5 + b.phase) * 1.65 + vortex * 0.4, vortex * 0.7);
        z = THREE.MathUtils.lerp(z, Math.sin(va) * vr * 0.55 + 0.8, vortex * 0.7);
      }

      target.set(x, y, z);
      const dx = target.x - prevPos[i].x;
      const dy = target.y - prevPos[i].y;
      const dz = target.z - prevPos[i].z;
      body.position.copy(target);

      if (Math.abs(dx) + Math.abs(dz) > 0.0005 && perchWave < 0.8) {
        body.rotation.y = Math.atan2(dx, dz);
        body.rotation.x = THREE.MathUtils.clamp(-dy * 4.5 - 0.35, -0.85, 0.45);
        body.rotation.z = Math.sin(t * 2.2 + b.phase) * 0.14;
      } else {
        body.rotation.x = -0.25;
        body.rotation.z = 0;
      }

      prevPos[i].copy(target);

      const portraitCull = toPortrait > 0.5 && i % 3 === 0 ? 1.0 - THREE.MathUtils.smoothstep(toPortrait, 0.5, 0.9) : 1.0;
      body.scale.setScalar(b.scale * intensity * portraitCull);

      const flapRate = THREE.MathUtils.lerp(b.flapSpeed + vortex * 7.0, 1.8, perchWave);
      const flapAmp = THREE.MathUtils.lerp(0.95, 0.24, perchWave);
      const flap = Math.sin(t * flapRate + b.phase) * flapAmp + 0.15;

      const lw = leftWingRefs.current[i];
      const rw = rightWingRefs.current[i];
      if (lw) lw.rotation.y = -flap;
      if (rw) rw.rotation.y = Math.PI + flap;
    }
  });

  if (!butterflyTextures || butterflyTextures.length === 0) return null;

  return (
    <group ref={groupRef}>
      {agents.map((b, i) => (
        <group key={i} ref={(el) => { bodyRefs.current[i] = el; }}>
          {/* Right wing */}
          <group ref={(el) => { leftWingRefs.current[i] = el; }}>
            <mesh geometry={wingGeo}>
              <meshBasicMaterial
                map={butterflyTextures[b.variant % butterflyTextures.length]}
                transparent
                opacity={0.96}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>

          {/* Mirrored Left wing */}
          <group ref={(el) => { rightWingRefs.current[i] = el; }}>
            <mesh geometry={wingGeo}>
              <meshBasicMaterial
                map={butterflyTextures[b.variant % butterflyTextures.length]}
                transparent
                opacity={0.96}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
