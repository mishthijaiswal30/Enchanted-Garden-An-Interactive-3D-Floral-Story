import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { skyVertexShader, skyFragmentShader } from '../shaders/skyShader';
import { storyState } from '../../state/storyState';
import { createMistTexture, createGlowTexture } from '../../utils/floralTextures';

export function EnchantedSky() {
  const skyMatRef = useRef();
  const starsRef = useRef();
  const starsMatRef = useRef();
  const moonGroupRef = useRef();
  const moonMatRef = useRef();
  const moonHaloMatRef = useRef();
  const rayRefs = useRef([]);
  const cloudRefs = useRef([]);

  const mistTex = useMemo(() => createMistTexture(), []);
  const glowTex = useMemo(() => createGlowTexture(), []);

  // 3,200 crisp twinkling stars scattered across the deep velvet sky
  const starGeo = useMemo(() => {
    const count = 3200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 1.65 - 0.55);
      const r = 13 + Math.random() * 6;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) + 0.4;
      positions[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 1.5;

      const pick = Math.random();
      if (pick < 0.55) {
        colors[i * 3] = 0.96; colors[i * 3 + 1] = 0.98; colors[i * 3 + 2] = 1.0;
      } else if (pick < 0.78) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.90; colors[i * 3 + 2] = 0.72;
      } else {
        colors[i * 3] = 0.78; colors[i * 3 + 1] = 0.80; colors[i * 3 + 2] = 1.0;
      }
      seeds[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    return geo;
  }, []);

  const starShader = useMemo(() => ({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.96 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = color;
        vTwinkle = 0.42 + 0.58 * sin(uTime * (1.2 + aSeed * 2.8) + aSeed * 62.8);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (1.5 + aSeed * 3.1) * (14.5 / -mvPos.z) * (0.75 + 0.35 * vTwinkle);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float dist = length(d) * 2.0;
        if (dist > 1.0) discard;
        float core = pow(1.0 - dist, 2.3);
        gl_FragColor = vec4(vColor, core * uOpacity * vTwinkle);
      }
    `,
  }), []);

  // Ethereal diagonal silver moonlight shafts filtering into the night garden
  const moonRays = useMemo(() => [
    { x: 2.3, y: 1.1, z: -4.2, w: 1.45, h: 7.4, rot: 0.38 },
    { x: 0.6, y: 1.0, z: -4.6, w: 1.9, h: 7.8, rot: 0.34 },
    { x: -1.1, y: 0.9, z: -4.4, w: 1.35, h: 7.0, rot: 0.41 },
  ], []);

  const clouds = useMemo(() => [
    { x: -3.6, y: 2.4, z: -7.8, s: 5.8, speed: 0.055, phase: 0.4 },
    { x: 2.2, y: 2.6, z: -8.6, s: 6.4, speed: 0.045, phase: 1.6 },
    { x: 0.1, y: 1.9, z: -7.2, s: 5.2, speed: 0.06, phase: 3.1 },
  ], []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uNightFactor: { value: 1.0 },
    uTwilightFocus: { value: 0.0 },
    uMoonGlow: { value: 1.0 },
  }), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (skyMatRef.current) {
      skyMatRef.current.uniforms.uTime.value = t;
      skyMatRef.current.uniforms.uTwilightFocus.value = storyState.twilightFocus;
      skyMatRef.current.uniforms.uMoonGlow.value = storyState.moonOpacity;
    }

    if (starsMatRef.current) {
      starsMatRef.current.uniforms.uTime.value = t;
      starsMatRef.current.uniforms.uOpacity.value = storyState.starOpacity;
    }
    if (starsRef.current) {
      starsRef.current.rotation.z = t * 0.006;
    }

    if (moonGroupRef.current && moonMatRef.current && moonHaloMatRef.current) {
      const mOp = storyState.moonOpacity * (1.0 - storyState.twilightFocus * 0.78);
      moonGroupRef.current.visible = mOp > 0.02;
      moonGroupRef.current.position.set(2.95 + Math.sin(t * 0.06) * 0.08, 2.28, -9.2);
      moonMatRef.current.opacity = mOp * 0.82;
      moonHaloMatRef.current.opacity = mOp * (0.24 + 0.04 * Math.sin(t * 0.7));
    }

    rayRefs.current.forEach((ray, i) => {
      if (!ray) return;
      const beam = storyState.moonbeamIntensity * (1.0 - storyState.twilightFocus * 0.85);
      ray.material.opacity = beam * (0.026 + 0.01 * Math.sin(t * 0.55 + i * 1.4));
    });

    cloudRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const c = clouds[i];
      mesh.position.x = c.x + Math.sin(t * c.speed + c.phase) * 0.8;
      mesh.material.opacity = (1.0 - storyState.twilightFocus * 0.75) * 0.14;
    });
  });

  return (
    <group>
      {/* Pure velvety midnight sky dome */}
      <mesh>
        <sphereGeometry args={[24, 32, 24]} />
        <shaderMaterial
          ref={skyMatRef}
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={skyVertexShader}
          fragmentShader={skyFragmentShader}
        />
      </mesh>

      {/* Crisp twinkling starfield */}
      <points ref={starsRef} geometry={starGeo}>
        <shaderMaterial
          ref={starsMatRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexColors
          {...starShader}
        />
      </points>

      {/* Luminous full moon inspired by night-garden references */}
      <group ref={moonGroupRef} position={[2.95, 2.28, -9.2]}>
        <mesh>
          <planeGeometry args={[4.2, 4.2]} />
          <meshBasicMaterial
            ref={moonHaloMatRef}
            map={glowTex}
            color="#b8d4ff"
            transparent
            opacity={0.45}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh>
          <circleGeometry args={[0.56, 48]} />
          <meshBasicMaterial ref={moonMatRef} color="#f5f8ff" transparent opacity={0.95} depthWrite={false} />
        </mesh>
      </group>

      {/* Soft angled silver moonlight rays filtering across the garden */}
      {moonRays.map((r, i) => (
        <mesh
          key={i}
          ref={(el) => { rayRefs.current[i] = el; }}
          position={[r.x, r.y, r.z]}
          rotation={[0, 0, r.rot]}
          scale={[r.w, r.h, 1]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={glowTex}
            color="#c2dbff"
            transparent
            opacity={0.055}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Subtle night cloud wisps */}
      {clouds.map((c, i) => (
        <mesh
          key={i}
          ref={(el) => { cloudRefs.current[i] = el; }}
          position={[c.x, c.y, c.z]}
          scale={[c.s, c.s * 0.42, 1]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={mistTex}
            color="#4a588a"
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
