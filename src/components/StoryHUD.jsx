import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, RotateCcw, ImagePlus, Volume2, VolumeX, Crop } from 'lucide-react';
import { CHAPTERS, STORY_DURATION } from '../three/sceneConfig';

/**
 * Minimal, poetic glass HUD hovering gracefully at top & bottom edges
 * so the floating 3D enchanted garden card remains the undisputed centerpiece!
 */
export function StoryHUD({
  chapterIndex,
  progress,
  isPlaying,
  isFinished,
  portraitMode,
  isMuted,
  isLoadingPhoto,
  onTogglePlay,
  onReplay,
  onSeekChapter,
  onTogglePortraitMode,
  onUploadPhoto,
  onToggleMute,
}) {
  const fileRef = useRef(null);
  const chapter = CHAPTERS[chapterIndex] ?? CHAPTERS[0];

  return (
    <div className="hud-overlay">
      {/* Top whisper title — fades gently per chapter */}
      <div className="hud-top">
        <AnimatePresence mode="wait">
          <motion.div
            key={chapter.id}
            className="chapter-whisper"
            initial={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            <span
              className="chapter-dot-glow"
              style={{ backgroundColor: chapter.accent, boxShadow: `0 0 12px ${chapter.accent}` }}
            />
            <span className="chapter-title">{chapter.title}</span>
            <span className="chapter-sep">·</span>
            <span className="chapter-subtitle">{chapter.subtitle}</span>
          </motion.div>
        </AnimatePresence>

        {/* Minimal corner utility buttons */}
        <div className="hud-top-actions">
          <button
            className="glass-icon-btn"
            onClick={onTogglePortraitMode}
            title={portraitMode === 'crop' ? 'Switch to full uncropped photo' : 'Switch to centered portrait focus'}
            aria-label="Toggle portrait framing"
          >
            <Crop size={14} />
            <span className="btn-label">{portraitMode === 'crop' ? 'Portrait' : 'Full'}</span>
          </button>

          <button
            className="glass-icon-btn"
            onClick={() => fileRef.current?.click()}
            disabled={isLoadingPhoto}
            title="Use your own photograph for the final floral portrait"
            aria-label="Upload custom portrait photo"
          >
            <ImagePlus size={14} />
            <span className="btn-label">{isLoadingPhoto ? 'Sampling…' : 'Photo'}</span>
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadPhoto(f);
              e.target.value = '';
            }}
          />

          <button
            className="glass-icon-btn icon-only"
            onClick={onToggleMute}
            title={isMuted ? 'Enable gentle music-box chimes' : 'Mute ambient chimes'}
            aria-label="Toggle ambient audio"
          >
            {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>
      </div>

      {/* Bottom slim glass navigation capsule */}
      <div className="hud-bottom">
        <div className="glass-dock">
          <button
            className="dock-btn"
            onClick={isFinished ? onReplay : onTogglePlay}
            aria-label={isFinished ? 'Replay story' : isPlaying ? 'Pause story' : 'Play story'}
            title={isFinished ? 'Replay' : isPlaying ? 'Pause' : 'Play'}
          >
            {isFinished ? <RotateCcw size={15} /> : isPlaying ? <Pause size={15} /> : <Play size={15} />}
          </button>

          {/* Interactive chapter timeline dots + fine glowing progress thread */}
          <div className="chapter-track">
            <div className="chapter-rail">
              <div
                className="chapter-rail-fill"
                style={{
                  width: `${Math.min(100, progress * 100)}%`,
                  background: `linear-gradient(90deg, #9dbaff, #ffd875, #88eeff, #ff8fb8, #ffc4de)`,
                }}
              />
            </div>

            {CHAPTERS.map((ch) => {
              const pct = (ch.time / STORY_DURATION) * 100;
              const isActive = ch.index === chapterIndex;
              const isPast = progress * STORY_DURATION >= ch.time - 0.1;
              return (
                <button
                  key={ch.id}
                  className={`track-dot ${isActive ? 'active' : ''} ${isPast ? 'past' : ''}`}
                  style={{ left: `${pct}%`, '--dot-accent': ch.accent }}
                  onClick={() => onSeekChapter(ch.index)}
                  title={ch.title}
                  aria-label={`Jump to ${ch.title}`}
                />
              );
            })}
          </div>

          <button
            className={`dock-replay-pill ${isFinished ? 'highlight' : ''}`}
            onClick={onReplay}
            aria-label="Replay entire story"
            title="Replay from Morning Bloom"
          >
            <RotateCcw size={13} />
            <span>Replay</span>
          </button>
        </div>

        <div className="hud-hint">
          Move cursor or tilt device to explore · Click any glowing dot to jump between moments
        </div>
      </div>
    </div>
  );
}
