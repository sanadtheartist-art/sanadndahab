import React from 'react';

/**
 * Lightweight inline SVG accents inspired by 1930s rubber-hose cartoon cinema
 * (Cuphead energy) tuned to Sanad's exact dark + orange/yellow/cyan mural palette.
 * Pure vector, zero external assets, aria-hidden by default.
 */

export const StarTwinkle = ({ className = '', color = 'var(--yellow)', size = 24 }) => (
  <svg
    className={`cartoon-twinkle ${className}`.trim()}
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M16 1C17.6 9.8 22.2 14.4 31 16C22.2 17.6 17.6 22.2 16 31C14.4 22.2 9.8 17.6 1 16C9.8 14.4 14.4 9.8 16 1Z"
      fill={color}
      stroke="#101012"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const PaintSwoosh = ({ className = '' }) => (
  <svg
    className={`hero-ink-swoosh ${className}`.trim()}
    viewBox="0 0 260 28"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      className="hero-ink-swoosh-back"
      d="M6 19C62 7 156 5 254 15"
      stroke="#ffd400"
      strokeWidth="7"
      strokeLinecap="round"
    />
    <path
      className="hero-ink-swoosh-front"
      d="M10 15C74 4 168 3 250 12"
      stroke="#00c6d3"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  </svg>
);

export const CelCornerMarks = ({ className = '' }) => (
  <div className={`cel-corner-marks ${className}`.trim()} aria-hidden="true">
    <span className="cel-mark cel-mark-tl" />
    <span className="cel-mark cel-mark-tr" />
    <span className="cel-mark cel-mark-bl" />
    <span className="cel-mark cel-mark-br" />
  </div>
);

/**
 * Pie-eyed startled vintage starburst for the 404 title card.
 */
export const ShockedStar = ({ className = '' }) => (
  <svg
    className={`shocked-star ${className}`.trim()}
    viewBox="0 0 96 96"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M48 6L58 30L84 20L69 43L92 56L65 62L70 88L48 71L26 88L31 62L4 56L27 43L12 20L38 30Z"
      fill="#ffd400"
      stroke="#101012"
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <ellipse cx="40" cy="48" rx="6" ry="8" fill="#f6f5f2" stroke="#101012" strokeWidth="2.8" />
    <ellipse cx="56" cy="48" rx="6" ry="8" fill="#f6f5f2" stroke="#101012" strokeWidth="2.8" />
    <path d="M40 48L43 46A3.2 4 0 1 0 43.2 49.5Z" fill="#101012" />
    <path d="M56 48L59 46A3.2 4 0 1 0 59.2 49.5Z" fill="#101012" />
    <ellipse cx="48" cy="61" rx="4.5" ry="5.5" fill="#101012" />
  </svg>
);
