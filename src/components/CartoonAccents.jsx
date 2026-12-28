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
 * Tiny 1930s rubber-hose pie-eyed spray-can buddy tailored to Sanad's mural art.
 * Styled directly with the site's ink (#101012), paper (#f6f5f2), orange, yellow & cyan.
 */
export const SprayBuddy = ({ className = '' }) => (
  <svg
    className={`spray-buddy ${className}`.trim()}
    viewBox="0 0 110 132"
    fill="none"
    aria-hidden="true"
  >
    {/* Tiny comic puff coming out of the nozzle */}
    <g className="spray-buddy-puff">
      <circle cx="94" cy="18" r="6" fill="#00c6d3" stroke="#101012" strokeWidth="2.5" />
      <circle cx="83" cy="12" r="4.2" fill="#ffd400" stroke="#101012" strokeWidth="2.2" />
      <circle cx="101" cy="28" r="3.5" fill="#f6f5f2" stroke="#101012" strokeWidth="2" />
    </g>

    {/* Bouncing rubber-hose legs */}
    <path
      d="M42 106C40 116 34 119 30 121"
      stroke="#101012"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M42 106C40 116 34 119 30 121"
      stroke="#f6f5f2"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <ellipse cx="26" cy="122" rx="10" ry="5.5" fill="#ffd400" stroke="#101012" strokeWidth="3" />

    <path
      d="M66 106C68 115 74 119 79 121"
      stroke="#101012"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M66 106C68 115 74 119 79 121"
      stroke="#f6f5f2"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <ellipse cx="83" cy="122" rx="10" ry="5.5" fill="#ffd400" stroke="#101012" strokeWidth="3" />

    {/* Little waving rubber-hose arm on left */}
    <g className="spray-buddy-arm">
      <path
        d="M27 71C15 68 10 58 14 48"
        stroke="#101012"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M27 71C15 68 10 58 14 48"
        stroke="#f6f5f2"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="15" cy="44" r="7.5" fill="#f6f5f2" stroke="#101012" strokeWidth="2.8" />
    </g>

    {/* Spray-can body */}
    <g className="spray-buddy-body">
      {/* Nozzle button */}
      <rect x="46" y="13" width="18" height="12" rx="4" fill="#ffd400" stroke="#101012" strokeWidth="3" />
      <rect x="61" y="17" width="8" height="5" rx="2" fill="#101012" />
      {/* Dome shoulder */}
      <path
        d="M28 43C28 29 40 24 55 24C70 24 82 29 82 43Z"
        fill="#f6f5f2"
        stroke="#101012"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Highlight crescent on dome */}
      <path d="M36 37C39 32 45 30 50 30" stroke="#00c6d3" strokeWidth="3" strokeLinecap="round" />
      {/* Main cylinder */}
      <rect
        x="26"
        y="42"
        width="58"
        height="64"
        rx="8"
        fill="#ff5a1f"
        stroke="#101012"
        strokeWidth="3.5"
      />
      {/* Label band */}
      <rect x="28" y="61" width="54" height="33" fill="#ffd400" stroke="#101012" strokeWidth="2.5" />
      {/* Paint drip on label */}
      <path
        d="M37 61V68C37 70 41 70 41 68V61M71 61V71C71 73 75 73 75 71V61"
        fill="#ff5a1f"
        stroke="#101012"
        strokeWidth="2"
      />
      {/* Little star emblem */}
      <path
        d="M55 76L57 82L63 84L57 86L55 92L53 86L47 84L53 82Z"
        fill="#00c6d3"
        stroke="#101012"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Bottom metal rim */}
      <rect x="25" y="100" width="60" height="8" rx="4" fill="#f6f5f2" stroke="#101012" strokeWidth="3" />

      {/* Classic 1930s pie-cut cartoon eyes */}
      <g className="spray-buddy-eyes">
        <ellipse cx="46" cy="54" rx="7.5" ry="9.5" fill="#f6f5f2" stroke="#101012" strokeWidth="2.6" />
        <ellipse cx="64" cy="54" rx="7.5" ry="9.5" fill="#f6f5f2" stroke="#101012" strokeWidth="2.6" />
        {/* Left pie-cut pupil */}
        <path d="M47 54L50.5 51.5A4.6 5.6 0 1 0 51.2 55.8Z" fill="#101012" />
        {/* Right pie-cut pupil */}
        <path d="M65 54L68.5 51.5A4.6 5.6 0 1 0 69.2 55.8Z" fill="#101012" />
      </g>

      {/* Joyful vintage smile */}
      <path
        d="M44 68C48 74 62 74 66 68"
        stroke="#101012"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Tiny cheeky shine */}
      <path d="M32 47V57" stroke="#f6f5f2" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
    </g>
  </svg>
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
