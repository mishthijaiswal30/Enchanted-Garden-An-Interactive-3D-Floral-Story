import React from 'react';
import { motion } from 'framer-motion';

export function LoadingScreen() {
  return (
    <motion.div
      className="loading-screen"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.9, ease: 'easeInOut' } }}
    >
      <div className="loading-emblem">
        <div className="loading-orb" />
        <div className="loading-ring" />
      </div>
      <div className="loading-text">
        <h1>Enchanted Garden</h1>
        <p>Weaving petals &amp; memories into light…</p>
      </div>
    </motion.div>
  );
}
