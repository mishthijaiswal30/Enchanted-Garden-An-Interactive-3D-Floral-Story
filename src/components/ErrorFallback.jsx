import React from 'react';

export function ErrorFallback({ message }) {
  return (
    <div className="error-fallback">
      <div className="error-card">
        <h2>Enchanted Garden</h2>
        <p>{message || 'WebGL is unavailable in this browser or device context.'}</p>
        <p className="error-sub">Please try opening this experience in a modern browser with hardware acceleration enabled.</p>
      </div>
    </div>
  );
}
