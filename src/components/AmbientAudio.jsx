import { useEffect, useRef } from 'react';

/**
 * Synthesizes a delicate, dreamy fairytale music-box chime chord progression
 * purely with the Web Audio API — no external audio files required.
 */
export function useAmbientAudio(isMuted, chapterIndex) {
  const ctxRef = useRef(null);
  const timerRef = useRef(null);
  const noteStepRef = useRef(0);

  useEffect(() => {
    if (isMuted) {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Soft pentatonic/lydian fairytale note scales per chapter mood
    const scales = [
      [523.25, 659.25, 783.99, 987.77, 1046.5], // Morning Bloom (C maj7)
      [440.00, 523.25, 659.25, 783.99, 880.00], // Sunset (A min7)
      [392.00, 493.88, 587.33, 739.99, 987.77], // Fireflies (G maj7 shimmer)
      [493.88, 659.25, 739.99, 987.77, 1174.6], // Sunrise (E maj warmth)
      [523.25, 659.25, 783.99, 987.77, 1318.5], // Heart (luminous C-E-G-B-E)
      [587.33, 698.46, 880.00, 1046.5, 1396.9], // Portrait (F maj9 tender glow)
    ];

    const playChime = () => {
      if (!ctxRef.current || ctxRef.current.state !== 'running') return;
      const scale = scales[chapterIndex % scales.length];
      const freq = scale[noteStepRef.current % scale.length];
      noteStepRef.current += 1;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.012, now);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);

      osc.connect(gain);
      gain.connect(ctx.destination);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.042, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 2.7);
      overtone.stop(now + 2.7);
    };

    playChime();
    timerRef.current = setInterval(playChime, 1350);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [isMuted, chapterIndex]);
}
