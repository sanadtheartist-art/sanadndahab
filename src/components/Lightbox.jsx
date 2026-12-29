import React, { useEffect, useRef } from 'react';

/**
 * Accessible image lightbox with tap-to-close, keyboard (Esc / Left / Right),
 * and touch swipe navigation. Zero dependencies.
 */
const Lightbox = ({ images = [], index = 0, onClose, onChangeIndex, title = '' }) => {
  const touchStartX = useRef(null);
  const current = images[index];

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
      if (event.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex?.((index + 1) % images.length);
      }
      if (event.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex?.((index - 1 + images.length) % images.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [images.length, index, onClose, onChangeIndex]);

  if (!current) return null;

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null || images.length < 2) return;
    const endX = event.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0) onChangeIndex?.((index + 1) % images.length);
      else onChangeIndex?.((index - 1 + images.length) % images.length);
    }
  };

  const src = typeof current === 'string' ? current : current.src;
  const alt = typeof current === 'string' ? `${title} — image ${index + 1}` : current.alt || title;

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title ? `Enlarged photo: ${title}` : 'Enlarged photo'}
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="lightbox-inner" onClick={e => e.stopPropagation()}>
        <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close photo">
          ✕
        </button>

        {images.length > 1 && (
          <button
            type="button"
            className="lightbox-nav lightbox-prev"
            onClick={() => onChangeIndex?.((index - 1 + images.length) % images.length)}
            aria-label="Previous photo"
          >
            ←
          </button>
        )}

        <img src={src} alt={alt} className="lightbox-img" />

        {images.length > 1 && (
          <button
            type="button"
            className="lightbox-nav lightbox-next"
            onClick={() => onChangeIndex?.((index + 1) % images.length)}
            aria-label="Next photo"
          >
            →
          </button>
        )}

        <div className="lightbox-caption">
          <span>{alt}</span>
          {images.length > 1 && <span>{index + 1} / {images.length}</span>}
        </div>
      </div>
    </div>
  );
};

export default Lightbox;
