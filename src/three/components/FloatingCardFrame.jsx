import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RenderTexture, PerspectiveCamera } from '@react-three/drei';
import { CARD_CONFIG } from '../sceneConfig';
import { CardSceneContent } from './CardSceneContent';
import { FloatingParticles } from './FloatingParticles';
import { glassSheenVertexShader, glassSheenFragmentShader } from '../shaders/glassCardShader';
import { createGlowTexture } from '../../utils/floralTextures';
import { storyState } from '../../state/storyState';

/**
 * Helper to create a centered rounded rectangle THREE.Shape.
 */
function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Helper to build a rounded rectangle ShapeGeometry with normalized [0..1] UVs
 * so RenderTexture maps pixel-perfectly edge-to-edge with zero distortion.
 */
function createNormalizedRoundedPlane(w, h, r, curveSegments = 28) {
  const shape = createRoundedRectShape(w, h, r);
  const geo = new THREE.ShapeGeometry(shape, curveSegments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + w / 2) / w;
    const v = (pos.getY(i) + h / 2) / h;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Outer rim frame geometry (beveled rounded border ring with hole cut out for the glass window).
 */
function createBezelExtrudeGeometry(w, h, r, framePad, depth) {
  const outer = createRoundedRectShape(w + framePad * 2, h + framePad * 2, r + framePad);
  const inner = createRoundedRectShape(w - 0.015, h - 0.015, Math.max(0.05, r - 0.01));
  outer.holes.push(inner);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: CARD_CONFIG.bevelThickness,
    bevelSize: CARD_CONFIG.bevelSize,
    bevelSegments: 5,
    curveSegments: 28,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Solid rounded backing shell so turning/tilting the card shows real luxurious 3D thickness & backplate.
 */
function createBackBodyGeometry(w, h, r, depth) {
  const shape = createRoundedRectShape(w + 0.14, h + 0.14, r + 0.07);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 28,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

export function FloatingCardFrame({ floralData, spriteAssets }) {
  const cardGroupRef = useRef();
  const shadowRef = useRef();
  const sheenMatRef = useRef();
  const backRimRef = useRef();
  const { size, viewport } = useThree();

  const { width, height, depth, cornerRadius } = CARD_CONFIG;
  const glowTex = useMemo(() => createGlowTexture(), []);

  // Dynamically adapt card scale & camera fit across desktop, laptop, tablet, and mobile portrait!
  const responsiveScale = useMemo(() => {
    const padX = size.width < 640 ? 0.88 : 0.82;
    const padY = size.height < 520 ? 0.78 : 0.80;
    const scaleX = (viewport.width * padX) / (width + 0.45);
    const scaleY = (viewport.height * padY) / (height + 0.65);
    return Math.min(scaleX, scaleY, 1.18);
  }, [size.width, size.height, viewport.width, viewport.height, width, height]);

  // Adaptive RenderTexture resolution (sharp on retina desktop, smooth on mobile)
  const rtWidth = size.width < 768 ? 960 : 1408;
  const rtHeight = Math.round(rtWidth * (height / width));

  const frontGlassGeo = useMemo(() => createNormalizedRoundedPlane(width, height, cornerRadius, 32), [width, height, cornerRadius]);
  const sheenGeo = useMemo(() => createNormalizedRoundedPlane(width + 0.02, height + 0.02, cornerRadius + 0.01, 32), [width, height, cornerRadius]);
  const innerLineGeo = useMemo(() => createBezelExtrudeGeometry(width, height, cornerRadius, 0.028, 0.02), [width, height, cornerRadius]);
  const bezelGeo = useMemo(() => createBezelExtrudeGeometry(width, height, cornerRadius, 0.08, depth), [width, height, cornerRadius, depth]);
  const backBodyGeo = useMemo(() => createBackBodyGeometry(width, height, cornerRadius, 0.06), [width, height, cornerRadius]);

  const sheenUniforms = useMemo(() => ({
    uPointer: { value: new THREE.Vector2(0, 0) },
    uHover: { value: 0 },
    uTime: { value: 0 },
  }), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // Smooth pointer interpolation
    const targetPX = THREE.MathUtils.clamp(storyState.pointerX + storyState.gyroX, -1, 1);
    const targetPY = THREE.MathUtils.clamp(storyState.pointerY + storyState.gyroY, -1, 1);
    storyState.smoothPointerX = THREE.MathUtils.lerp(storyState.smoothPointerX, targetPX, 1 - Math.exp(-dt * 5.2));
    storyState.smoothPointerY = THREE.MathUtils.lerp(storyState.smoothPointerY, targetPY, 1 - Math.exp(-dt * 5.2));

    const targetHover = storyState.isHoveringCard ? 1 : 0;
    storyState.hoverAmount = THREE.MathUtils.lerp(storyState.hoverAmount, targetHover, 1 - Math.exp(-dt * 4.5));

    const px = storyState.smoothPointerX;
    const py = storyState.smoothPointerY;

    if (cardGroupRef.current) {
      // Gentle magical floating bob + smooth mouse-based 3D perspective tilt + hover elevation!
      const floatY = Math.sin(t * 0.72) * 0.085 + storyState.hoverAmount * 0.065;
      const floatZ = Math.cos(t * 0.55) * 0.06 + storyState.hoverAmount * 0.24;

      const rotY = px * 0.21 + Math.sin(t * 0.42) * 0.025;
      const rotX = -py * 0.145 + Math.cos(t * 0.36) * 0.018;
      const rotZ = px * 0.012 + Math.sin(t * 0.3) * 0.008;

      cardGroupRef.current.position.y = floatY;
      cardGroupRef.current.position.z = floatZ;
      cardGroupRef.current.rotation.set(rotX, rotY, rotZ);
      cardGroupRef.current.scale.setScalar(responsiveScale * (1 + storyState.hoverAmount * 0.016));
    }

    if (shadowRef.current) {
      shadowRef.current.position.x = -px * 0.28;
      shadowRef.current.position.y = (-height * 0.58 * responsiveScale) + Math.sin(t * 0.72) * 0.03;
      const sScale = responsiveScale * (1.0 - storyState.hoverAmount * 0.04);
      shadowRef.current.scale.set(width * 1.38 * sScale, 1.35 * sScale, 1);
    }

    if (sheenMatRef.current) {
      sheenMatRef.current.uniforms.uPointer.value.set(px, py);
      sheenMatRef.current.uniforms.uHover.value = storyState.hoverAmount;
      sheenMatRef.current.uniforms.uTime.value = t;
    }

    // Subtle shifting midnight halo behind the floating card matching the current moment
    if (backRimRef.current) {
      const c = backRimRef.current.material.color;
      if (storyState.portraitHalo > 0.25) {
        c.set('#f594c8');
      } else if (storyState.gardenToHeart > 0.35) {
        c.set('#ff6fa8');
      } else if (storyState.butterflyIntensity > 0.55) {
        c.set('#68c8ff');
      } else if (storyState.fireflyIntensity > 0.6) {
        c.set('#e6b256');
      } else {
        c.set('#6b88e6');
      }
      backRimRef.current.material.opacity = 0.16 + storyState.hoverAmount * 0.10 + Math.sin(t * 0.9) * 0.03;
    }
  });

  const frontZ = depth / 2 + 0.012;

  return (
    <group>
      {/* Subtle drifting outer sparkles & petals in deep space behind the card */}
      <group position={[0, 0, -2.5]}>
        <FloatingParticles count={70} spreadX={14} spreadY={9} spreadZ={3.5} mode="outer" petalTex={spriteAssets?.heroTextures?.[0] || null} />
      </group>

      {/* Atmospheric radiant backlight aura behind the floating card */}
      <mesh ref={backRimRef} position={[0, 0, -1.6]} scale={[width * 1.95 * responsiveScale, height * 1.95 * responsiveScale, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={glowTex}
          color="#ffb8d2"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Soft grounded studio shadow underneath the floating card */}
      <mesh ref={shadowRef} position={[0, -2.6, -1.1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={glowTex}
          color="#04040f"
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>

      {/* The hero floating 3D rounded glass card */}
      <group
        ref={cardGroupRef}
        onPointerOver={() => { storyState.isHoveringCard = true; }}
        onPointerOut={() => { storyState.isHoveringCard = false; }}
      >
        {/* Solid chamfered back shell */}
        <mesh geometry={backBodyGeo} position={[0, 0, -depth / 2 - 0.03]}>
          <meshStandardMaterial
            color="#1c1933"
            roughness={0.32}
            metalness={0.68}
          />
        </mesh>

        {/* Sculpted metallic pearl-champagne outer bezel giving realistic 3D thickness */}
        <mesh geometry={bezelGeo} position={[0, 0, 0]}>
          <meshStandardMaterial
            color="#f5e3d8"
            roughness={0.22}
            metalness={0.85}
            emissive="#63456b"
            emissiveIntensity={0.22}
          />
        </mesh>

        {/* Delicate inner champagne hairline frame border */}
        <mesh geometry={innerLineGeo} position={[0, 0, frontZ - 0.008]}>
          <meshStandardMaterial
            color="#ffe9c7"
            roughness={0.18}
            metalness={0.92}
            emissive="#ffd699"
            emissiveIntensity={0.32}
          />
        </mesh>

        {/* THE ENCHANTED 3D WINDOW — full miniature 3D universe cleanly clipped inside rounded corners! */}
        <mesh geometry={frontGlassGeo} position={[0, 0, frontZ]}>
          <meshBasicMaterial toneMapped={false}>
            <RenderTexture
              attach="map"
              width={rtWidth}
              height={rtHeight}
              samples={0}
              generateMipmaps={false}
            >
              <PerspectiveCamera
                makeDefault
                manual
                aspect={width / height}
                fov={44}
                near={0.1}
                far={60}
                position={[0, 0.55, 6.4]}
              />
              <CardSceneContent floralData={floralData} spriteAssets={spriteAssets} />
            </RenderTexture>
          </meshBasicMaterial>
        </mesh>

        {/* Dynamic glass specular reflection & Fresnel edge glow layer tracking mouse position */}
        <mesh geometry={sheenGeo} position={[0, 0, frontZ + 0.015]}>
          <shaderMaterial
            ref={sheenMatRef}
            uniforms={sheenUniforms}
            vertexShader={glassSheenVertexShader}
            fragmentShader={glassSheenFragmentShader}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Delicate floating outer sparkles & petals drifting softly in front for true 3D depth! */}
      <group position={[0, 0, 1.8]}>
        <FloatingParticles count={28} spreadX={11} spreadY={6.5} spreadZ={1.8} mode="outer" petalTex={spriteAssets?.heroTextures?.[1] || null} />
      </group>
    </group>
  );
}
