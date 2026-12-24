import React, { useState, useEffect, useRef, useCallback, Component } from 'react';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence } from 'framer-motion';
import { CardSceneContent } from './three/components/CardSceneContent';
import { buildFloralUniverseData } from './utils/portraitSampler';
import { loadPhotorealFloralAtlas, loadPhotorealButterflyTextures } from './utils/floralTextures';
import { createStoryTimeline, TIMELINE_SCALE } from './state/storyTimeline';
import { storyState } from './state/storyState';
import { PORTRAIT_MODES } from './three/sceneConfig';
import { LoadingScreen } from './components/LoadingScreen';
import { ErrorFallback } from './components/ErrorFallback';

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unable to initialize 3D scene.' };
  }
  render() {
    if (this.state.hasError) {
      return <ErrorFallback message={this.state.message} />;
    }
    return this.props.children;
  }
}

function checkWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export default function App() {
  const [webglOk] = useState(() => checkWebGL());
  const [floralData, setFloralData] = useState(null);
  const [spriteAssets, setSpriteAssets] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const timelineRef = useRef(null);
  const floralDataRef = useRef(null);
  const loopVeilRef = useRef(null);
  const audioRef = useRef(null);
  const audioUnlockedRef = useRef(false);

  const getOptimalParticleCount = () => {
    const isSmall = window.innerWidth < 768;
    return isSmall ? 12000 : 18500;
  };

  const loadPortraitData = useCallback(async (url, cropMask) => {
    try {
      const data = await buildFloralUniverseData(url, {
        count: getOptimalParticleCount(),
        cropMask,
      });
      if (floralDataRef.current?.portraitTexture) {
        floralDataRef.current.portraitTexture.dispose();
      }
      floralDataRef.current = data;
      setFloralData(data);
      setLoadError(null);
    } catch (err) {
      console.error('Failed to sample portrait:', err);
      setLoadError('Could not load the portrait photograph. Please ensure the image is accessible.');
    }
  }, []);

  // Load photorealistic botanical sprites + portrait photograph
  useEffect(() => {
    if (!webglOk) return;
    let cancelled = false;

    Promise.all([
      loadPhotorealFloralAtlas(),
      loadPhotorealButterflyTextures(),
    ])
      .then(([atlasBundle, butterflyTextures]) => {
        if (cancelled) return;
        setSpriteAssets({
          floralAtlas: atlasBundle.atlas,
          heroTextures: atlasBundle.heroTextures,
          butterflyTextures,
        });
      })
      .catch((err) => {
        console.error('Failed to load botanical sprites:', err);
        setLoadError('Could not load botanical flower textures.');
      });

    loadPortraitData(PORTRAIT_MODES.crop.url, PORTRAIT_MODES.crop.cropMask);

    return () => {
      cancelled = true;
    };
  }, [webglOk, loadPortraitData]);

  // Synchronized background audio unlock/start helper (handles browser autoplay policy silently)
  const startSyncedAudio = useCallback((seekSec = null) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (seekSec != null && Number.isFinite(seekSec)) {
      try {
        audio.currentTime = Math.max(0, seekSec);
      } catch {
        // Ignore seek errors before metadata is ready
      }
    }
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        audioUnlockedRef.current = true;
      }).catch(() => {
        // Browser blocked unmuted autoplay; first user interaction will start it cleanly in sync
      });
    }
  }, []);

  // Auto-start & endlessly loop the cinematic 3D story locked to `public/bg-music.mp3`
  useEffect(() => {
    if (!floralData || !spriteAssets || timelineRef.current) return;

    const tl = createStoryTimeline({
      onLoopFade: (fade) => {
        if (loopVeilRef.current) {
          loopVeilRef.current.style.opacity = String(fade);
        }
      },
      onLoopRestart: () => {
        if (audioUnlockedRef.current) {
          startSyncedAudio(0);
        }
      },
      onTick: (expectedAudioSec, loopFade) => {
        const audio = audioRef.current;
        if (!audio) return;
        // Softly swell volume in & out matching the scene crossfade veil
        const vol = Math.max(0, Math.min(1, (1 - loopFade) * 0.94));
        audio.volume = vol;

        // Gentle drift correction if tab was backgrounded or paused momentarily
        if (audioUnlockedRef.current && !audio.paused && expectedAudioSec < 29.8) {
          if (Math.abs(audio.currentTime - expectedAudioSec) > 0.35) {
            try {
              audio.currentTime = expectedAudioSec;
            } catch {
              // ignore
            }
          }
        }
      },
    });

    timelineRef.current = tl;
    const readyTimer = setTimeout(() => {
      setIsReady(true);
      tl.play(0);
      storyState.isPlaying = true;
      startSyncedAudio(0);
    }, 320);

    // Unlock audio on the very first touch, click, or keypress if autoplay was blocked
    const unlockOnGesture = () => {
      const audio = audioRef.current;
      const curTl = timelineRef.current;
      if (!audio || !curTl) return;
      if (audio.paused) {
        startSyncedAudio(curTl.time() / TIMELINE_SCALE);
      }
    };

    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('touchstart', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture);

    return () => {
      clearTimeout(readyTimer);
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('touchstart', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      if (audioRef.current) {
        audioRef.current.pause();
      }
      tl.kill();
      timelineRef.current = null;
    };
  }, [floralData, spriteAssets, startSyncedAudio]);

  // Subtle passive mouse / touch / gyroscope parallax inside the full-screen garden
  useEffect(() => {
    const onPointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -((e.clientY / window.innerHeight) * 2 - 1);
      storyState.pointerX = Math.max(-1, Math.min(1, nx));
      storyState.pointerY = Math.max(-1, Math.min(1, ny));
    };

    const onPointerLeave = () => {
      storyState.pointerX = 0;
      storyState.pointerY = 0;
    };

    const onDeviceOrientation = (e) => {
      if (e.gamma == null || e.beta == null) return;
      storyState.gyroX = Math.max(-0.55, Math.min(0.55, (e.gamma || 0) / 38));
      storyState.gyroY = Math.max(-0.45, Math.min(0.45, ((e.beta || 45) - 45) / 38));
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('deviceorientation', onDeviceOrientation, true);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('deviceorientation', onDeviceOrientation, true);
    };
  }, []);

  if (!webglOk) return <ErrorFallback />;
  if (loadError) return <ErrorFallback message={loadError} />;

  return (
    <div className="app-shell">
      {/* Synchronized background soundtrack — trimmed to end precisely with the final floral portrait */}
      <audio ref={audioRef} src="/bg-music.mp3" preload="auto" playsInline />

      {/* True full-screen edge-to-edge 3D enchanted garden */}
      <CanvasErrorBoundary>
        <div className="canvas-container">
          <Canvas
            dpr={[1, 2]}
            camera={{ position: [0, 1.85, 7.4], fov: 46, near: 0.1, far: 60 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
            }}
          >
            {floralData && spriteAssets && (
              <CardSceneContent floralData={floralData} spriteAssets={spriteAssets} />
            )}
          </Canvas>
        </div>
      </CanvasErrorBoundary>

      {/* Velvet crossfade veil used solely for seamless automatic loop restarts */}
      <div ref={loopVeilRef} className="loop-fade-veil" />

      {/* Elegant loading overlay while sampling textures & portrait pixels */}
      <AnimatePresence>{!isReady && <LoadingScreen />}</AnimatePresence>
    </div>
  );
}
