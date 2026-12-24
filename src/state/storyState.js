// Shared mutable animation state driven directly by GSAP at 60fps.
// Locked to a rich, velvet enchanted NIGHT aesthetic throughout the entire story.
export const storyState = {
  progress: 0,
  currentChapter: 0,
  isPlaying: true,
  loopFade: 1.0, // 0 = crystal clear, 1 = soft velvet transition between loops

  // Lush night garden parameters
  bloomProgress: 0.35,
  breezeStrength: 0.52,
  morningMist: 0.55,
  moonbeamIntensity: 0.85,

  // Night-locked atmosphere
  timeOfDay: 0.52,
  sunElevation: -0.45,
  sunAzimuth: 0.0,
  starOpacity: 0.96,
  moonOpacity: 1.0,
  sunriseGlow: 0.0,
  nightFactor: 1.0,
  twilightFocus: 0.0,

  // Fireflies & Butterflies
  fireflyIntensity: 0.28,
  fireflySpread: 1.0,
  butterflyIntensity: 0.22,
  butterflyVortex: 0.0,

  // Morph targets for 18,000+ photorealistic flowers
  gardenToHeart: 0.0,
  heartPulse: 0.0,
  heartToPortrait: 0.0,
  vortexSwirl: 0.0,
  portraitClarity: 0.0,
  portraitHalo: 0.0,
  heroFlowersFade: 1.0,
  terrainFade: 1.0,

  // Inner camera choreography
  camPosX: 0.0,
  camPosY: 1.85,
  camPosZ: 7.4,
  camLookX: 0.0,
  camLookY: -0.45,
  camLookZ: -0.4,

  // Pointer / Hover / Gyro interaction
  pointerX: 0,
  pointerY: 0,
  smoothPointerX: 0,
  smoothPointerY: 0,
  isHoveringCard: false,
  hoverAmount: 0,
  gyroX: 0,
  gyroY: 0,
};

export function resetStoryState() {
  storyState.progress = 0;
  storyState.currentChapter = 0;
  storyState.loopFade = 1.0;
  storyState.bloomProgress = 0.35;
  storyState.breezeStrength = 0.52;
  storyState.morningMist = 0.55;
  storyState.moonbeamIntensity = 0.85;
  storyState.timeOfDay = 0.52;
  storyState.sunElevation = -0.45;
  storyState.starOpacity = 0.96;
  storyState.moonOpacity = 1.0;
  storyState.sunriseGlow = 0.0;
  storyState.nightFactor = 1.0;
  storyState.twilightFocus = 0.0;
  storyState.fireflyIntensity = 0.28;
  storyState.fireflySpread = 1.0;
  storyState.butterflyIntensity = 0.22;
  storyState.butterflyVortex = 0.0;
  storyState.gardenToHeart = 0.0;
  storyState.heartPulse = 0.0;
  storyState.heartToPortrait = 0.0;
  storyState.vortexSwirl = 0.0;
  storyState.portraitClarity = 0.0;
  storyState.portraitHalo = 0.0;
  storyState.heroFlowersFade = 1.0;
  storyState.terrainFade = 1.0;
  storyState.camPosX = 0.0;
  storyState.camPosY = 1.85;
  storyState.camPosZ = 7.4;
  storyState.camLookX = 0.0;
  storyState.camLookY = -0.45;
  storyState.camLookZ = -0.4;
}
