import React, { useState } from 'react';

/**
 * Keyboard-accessible before/after comparison slider.
 * Renders only when both beforeUrl and afterUrl exist on a mural.
 */
const BeforeAfter = ({ beforeUrl, afterUrl, title = 'Mural' }) => {
  const [split, setSplit] = useState(50);
  if (!beforeUrl || !afterUrl) return null;

  return (
    <section className="before-after" aria-label={`Before and after photos of ${title}`}>
      <h2 className="before-after-heading">Before &amp; After</h2>
      <div className="before-after-stage">
        <img
          src={afterUrl}
          alt={`${title} after painting`}
          className="before-after-img"
          loading="lazy"
          decoding="async"
        />
        <div
          className="before-after-overlay"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <img
            src={beforeUrl}
            alt={`${title} before painting`}
            className="before-after-img"
            loading="lazy"
            decoding="async"
          />
        </div>
        <span className="before-after-tag before-tag" aria-hidden="true">Before</span>
        <span className="before-after-tag after-tag" aria-hidden="true">After</span>
        <div className="before-after-divider" style={{ left: `${split}%` }} aria-hidden="true" />
        <input
          type="range"
          min="0"
          max="100"
          value={split}
          onChange={e => setSplit(Number(e.target.value))}
          className="before-after-slider"
          aria-label="Compare before and after mural photo"
        />
      </div>
    </section>
  );
};

export default BeforeAfter;
