import gsap from 'gsap';
import { CHAPTERS, STORY_DURATION } from '../three/sceneConfig';
import { storyState, resetStoryState } from './storyState';

// Exact trimmed background audio duration (`public/bg-music.mp3`: 49.972s -> 80.327s = 30.354s)
export const AUDIO_DURATION = 30.354;
export const TIMELINE_SCALE = STORY_DURATION / AUDIO_DURATION; // ~1.44955

export function createStoryTimeline({ onChapterChange, onLoopFade, onLoopRestart, onTick } = {}) {
  resetStoryState();

  let lastChapter = -1;

  const tl = gsap.timeline({
    paused: true,
    repeat: -1,
    defaults: { ease: 'sine.inOut' },
    onRepeat: () => {
      lastChapter = -1;
      onChapterChange?.(0);
      onLoopRestart?.();
    },
    onUpdate: () => {
      const t = tl.time();
      storyState.progress = Math.min(1, t / STORY_DURATION);

      let active = 0;
      for (let i = CHAPTERS.length - 1; i >= 0; i--) {
        if (t >= CHAPTERS[i].time - 0.15) {
          active = i;
          break;
        }
      }
      if (active !== lastChapter) {
        lastChapter = active;
        storyState.currentChapter = active;
        onChapterChange?.(active);
      }
      onLoopFade?.(storyState.loopFade);
      onTick?.(t / TIMELINE_SCALE, storyState.loopFade);
    },
  });

  // Gentle velvet fade-in at the start of every loop
  tl.fromTo(storyState, { loopFade: 1.0 }, { loopFade: 0.0, duration: 1.4, ease: 'power2.out' }, 0.0);

  // ------------------------------------------------------------------
  // SCENE 1: MOONLIT GARDEN (0s -> 8.5s timeline | 0.0s -> 5.86s audio)
  // Spiral glide down from the glowing full moon into the luminous night garden
  // ------------------------------------------------------------------
  tl.to(storyState, { bloomProgress: 1.0, duration: 5.5, ease: 'power2.out' }, 0.0);
  tl.to(storyState, { camPosX: -0.42, camPosY: 0.45, camPosZ: 5.25, camLookY: -0.32, camLookZ: 0.0, duration: 7.5, ease: 'power2.inOut' }, 0.0);
  tl.to(storyState, { morningMist: 0.34, moonbeamIntensity: 0.95, duration: 6.0 }, 0.5);
  tl.to(storyState, { fireflyIntensity: 0.45, duration: 4.5 }, 3.5);

  // ------------------------------------------------------------------
  // SCENE 2: FIREFLY WHISPER (8.5s -> 16.5s timeline | 5.86s -> 11.38s audio)
  // Golden fireflies awaken with glowing trails, kissing moonlit petals
  // ------------------------------------------------------------------
  tl.to(storyState, { fireflyIntensity: 1.0, fireflySpread: 1.06, duration: 2.8, ease: 'power2.out' }, 8.3);
  tl.to(storyState, { breezeStrength: 0.72, moonbeamIntensity: 0.65, duration: 4.5 }, 8.8);
  tl.to(storyState, { camPosX: 0.45, camPosY: 0.32, camPosZ: 4.95, camLookY: -0.25, duration: 7.8, ease: 'sine.inOut' }, 8.5);
  tl.to(storyState, { butterflyIntensity: 0.42, duration: 3.0 }, 13.5);

  // ------------------------------------------------------------------
  // SCENE 3: IRIDESCENT WINGS (16.5s -> 24.5s timeline | 11.38s -> 16.90s audio)
  // Translucent sapphire, rose, pearl & golden butterflies fill the night air
  // ------------------------------------------------------------------
  tl.to(storyState, { butterflyIntensity: 1.0, duration: 2.6, ease: 'power2.out' }, 16.2);
  tl.to(storyState, { fireflyIntensity: 0.72, moonbeamIntensity: 0.9, duration: 3.5 }, 16.8);
  tl.to(storyState, { camPosX: 0.0, camPosY: 0.22, camPosZ: 5.55, camLookY: -0.14, duration: 7.5, ease: 'sine.inOut' }, 16.5);

  // ------------------------------------------------------------------
  // SCENE 4: HEART OF BLOOMS (24.5s -> 33.0s timeline | 16.90s -> 22.77s audio)
  // Upper aerial view over the continuous wind-swept moonlit grassland:
  // 18,500 flowers sweep into a lush white-daisy-rimmed 3D heart nestled inside the grass!
  // ------------------------------------------------------------------
  tl.to(storyState, { twilightFocus: 0.72, moonbeamIntensity: 0.16, morningMist: 0.18, breezeStrength: 0.92, duration: 3.2 }, 24.3);
  tl.to(storyState, { heroFlowersFade: 0.0, duration: 2.2, ease: 'power2.inOut' }, 24.5);
  tl.to(storyState, { gardenToHeart: 1.0, duration: 4.4, ease: 'power3.inOut' }, 24.6);
  tl.to(storyState, { fireflyIntensity: 0.58, fireflySpread: 0.88, butterflyIntensity: 0.92, duration: 2.8 }, 25.0);
  tl.to(storyState, { camPosX: 0.0, camPosY: 0.36, camPosZ: 5.95, camLookX: 0.0, camLookY: -0.04, duration: 4.2, ease: 'power2.inOut' }, 24.5);
  // Gentle alive heartbeat pulse
  tl.to(storyState, { heartPulse: 1.0, duration: 0.7, ease: 'sine.out' }, 29.4);
  tl.to(storyState, { heartPulse: 0.16, duration: 0.9, ease: 'sine.in' }, 30.1);
  tl.to(storyState, { heartPulse: 0.92, duration: 0.68, ease: 'sine.out' }, 31.0);
  tl.to(storyState, { heartPulse: 0.0, duration: 0.85, ease: 'sine.in' }, 31.68);

  // ------------------------------------------------------------------
  // SCENE 5: BLOOMING INTO YOU (33.0s -> 44.0s timeline | 22.77s -> 30.354s audio)
  // Vortex lifts the floral heart and reveals a crystal-clear floral portrait
  // synchronized precisely so the final line ends RIGHT as the last scene fades!
  // ------------------------------------------------------------------
  tl.to(storyState, { twilightFocus: 0.62, moonOpacity: 0.28, breezeStrength: 0.86, duration: 2.6 }, 33.0);
  tl.to(storyState, { butterflyVortex: 1.0, duration: 2.3, ease: 'power2.inOut' }, 33.0);
  tl.to(storyState, { butterflyVortex: 0.0, butterflyIntensity: 0.68, duration: 3.4, ease: 'power2.out' }, 35.8);
  tl.to(storyState, { vortexSwirl: 1.0, duration: 2.3, ease: 'power2.inOut' }, 33.0);
  tl.to(storyState, { vortexSwirl: 0.0, duration: 3.4, ease: 'power3.out' }, 35.3);
  tl.to(storyState, { heartToPortrait: 1.0, duration: 5.2, ease: 'power3.inOut' }, 33.3);
  tl.to(storyState, { portraitClarity: 1.0, duration: 3.6, ease: 'sine.inOut' }, 36.8);
  tl.to(storyState, { portraitHalo: 0.85, duration: 2.8, ease: 'power2.out' }, 37.5);
  tl.to(storyState, { fireflyIntensity: 0.44, duration: 2.6 }, 37.0);
  tl.to(storyState, { camPosX: 0.0, camPosY: 0.14, camPosZ: 5.38, camLookX: 0.0, camLookY: -0.02, duration: 5.5, ease: 'power2.inOut' }, 33.2);

  // Smooth velvet fade into the next seamless automatic loop (final vocal reverb tail completes at 30.354s)
  tl.to(storyState, { loopFade: 1.0, duration: 1.5, ease: 'power2.inOut' }, 42.5);

  tl.totalDuration(STORY_DURATION);
  // Locked precisely to `public/bg-music.mp3` (30.354s) so the final lyric ends exactly at scene end!
  tl.timeScale(TIMELINE_SCALE);
  return tl;
}
