import React, { useState } from 'react';

export const extractYouTubeId = (value) => {
  if (!value || typeof value !== 'string') return '';
  try {
    const url = new URL(value.trim());
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0] || '';
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      id = url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1] || '';
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
  } catch {
    return '';
  }
};

/**
 * Click-to-load YouTube facade: shows lightweight thumbnail until visitor clicks play.
 * Keeps LCP/INP fast and avoids loading third-party YouTube scripts on page load.
 */
const YouTubeFacade = ({ url, videoId: directId, title = 'YouTube video' }) => {
  const [loaded, setLoaded] = useState(false);
  const id = directId || extractYouTubeId(url);
  if (!id) return null;

  if (loaded) {
    return (
      <div className="project-embed">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
          title={title}
          style={{ width: '100%', aspectRatio: '16/9', display: 'block', border: 0 }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      className="yt-facade"
      onClick={() => setLoaded(true)}
      aria-label={`Play video: ${title}`}
    >
      <img
        src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
        alt={title}
        width="480"
        height="360"
        loading="lazy"
        decoding="async"
      />
      <span className="yt-facade-play" aria-hidden="true">▶</span>
    </button>
  );
};

export default YouTubeFacade;
