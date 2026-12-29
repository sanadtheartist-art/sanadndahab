import React, { useEffect, useRef, useState } from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { CelCornerMarks, PaintSwoosh, StarTwinkle } from './CartoonAccents';
import ResponsiveImage from './ResponsiveImage';
import { buildWhatsAppUrl } from '../config/siteFacts';

const Hero = () => {
  const { settings } = useSiteSettings();
  const { content } = useLanguage();
  const visualRef = useRef(null);
  const parallaxRaf = useRef(0);
  const configuredHeroImages = Array.isArray(settings?.heroImages)
    ? settings.heroImages.filter(image => typeof image === 'string' && image.trim())
    : [];
  const heroImages = [...new Set((configuredHeroImages.length
    ? [...configuredHeroImages, settings?.heroImage]
    : [settings?.heroImage, ...(Array.isArray(settings?.aboutImages) ? settings.aboutImages : []), settings?.aboutImage]
  ).filter(image => typeof image === 'string' && image.trim()).map(image => image.trim()))];
  const heroImageKey = heroImages.join('|');
  const heroImageCount = heroImages.length;
  const configuredInterval = Number(settings?.heroSlideInterval);
  const slideInterval = Number.isFinite(configuredInterval) && configuredInterval >= 3
    ? Math.min(configuredInterval, 6) * 1000
    : 5000;
  const [activeSlide, setActiveSlide] = useState(0);
  const portfolioId = settings?.pageSections?.find(section => section.type === 'works')?.id || 'works';
  const heroImage = heroImages[activeSlide % Math.max(heroImages.length, 1)];

  useEffect(() => {
    setActiveSlide(0);
  }, [heroImageKey]);

  useEffect(() => {
    if (heroImageCount < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide(current => (current + 1) % heroImageCount);
    }, slideInterval);
    return () => window.clearInterval(timer);
  }, [heroImageCount, heroImageKey, slideInterval]);

  const changeSlide = direction => {
    setActiveSlide(current => (current + direction + heroImages.length) % heroImages.length);
  };

  const handleVisualMove = event => {
    const el = visualRef.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const py = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    if (parallaxRaf.current) window.cancelAnimationFrame(parallaxRaf.current);
    parallaxRaf.current = window.requestAnimationFrame(() => {
      el.style.setProperty('--px', Math.max(-1, Math.min(1, px)).toFixed(3));
      el.style.setProperty('--py', Math.max(-1, Math.min(1, py)).toFixed(3));
    });
  };

  const handleVisualLeave = () => {
    const el = visualRef.current;
    if (!el) return;
    if (parallaxRaf.current) window.cancelAnimationFrame(parallaxRaf.current);
    el.style.setProperty('--px', '0');
    el.style.setProperty('--py', '0');
  };

  useEffect(() => () => {
    if (parallaxRaf.current) window.cancelAnimationFrame(parallaxRaf.current);
  }, []);

  return (
    <>
      <section className="hero-section wrap" id="top" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">{content.heroEyebrow}</p>
          <h1 id="hero-title">
            <span className="hero-title-top">{content.heroTitleTop}</span>
            <br />
            <span className="hero-accent-word">
              <span className="hero-accent-glow" aria-hidden="true">{content.heroTitleAccent}</span>
              <span className="hero-accent-fill">{content.heroTitleAccent}</span>
              <PaintSwoosh />
            </span>
          </h1>
          <p className="hero-description">{content.heroSubtitle}</p>
          <div className="hero-actions">
            <a className="button button-orange" href="#work">{content.heroWorks}<span aria-hidden="true">↘</span></a>
            <a className="button button-yellow" href={buildWhatsAppUrl()} target="_blank" rel="noopener noreferrer">{content.heroShop}<span aria-hidden="true">↗</span></a>
          </div>
          <p className="hero-location"><span aria-hidden="true">✳</span> {content.location}</p>
        </div>
        <div
          ref={visualRef}
          className="hero-visual"
          role={heroImages.length > 1 ? 'group' : undefined}
          aria-label={heroImages.length > 1 ? content.heroSlideshowLabel : undefined}
          onPointerMove={handleVisualMove}
          onPointerLeave={handleVisualLeave}
        >
          <div className="hero-art-backdrop" aria-hidden="true" />
          <div className="hero-cel-frame">
            <CelCornerMarks />
            {heroImage ? (
              <ResponsiveImage
                key={heroImage}
                className="hero-photo"
                src={heroImage}
                alt={content.heroImageAlt}
                sizes="(max-width: 800px) 100vw, 45vw"
                breakpoints={[400, 640, 900, 1200, 1600]}
                lazy={false}
                fetchPriority={activeSlide === 0 ? 'high' : 'auto'}
                onError={event => { event.currentTarget.style.visibility = 'hidden'; }}
              />
            ) : (
              <div className="hero-photo hero-photo-empty" aria-hidden="true">
                <span>✳</span><strong>DAHAB<br />ON THE WALL</strong>
              </div>
            )}
            <span key={`slide-glint-${heroImage || activeSlide}`} className="hero-slide-glint" aria-hidden="true" />
          </div>
          <StarTwinkle className="hero-star-a delay-1" color="var(--cyan)" size={24} />
          <StarTwinkle className="hero-star-b delay-2" color="var(--yellow)" size={28} />
          <span className="hero-sticker hero-sticker-top" aria-hidden="true">
            <span className="hero-sticker-copy" dir="ltr">ART<br />FROM<br />SINAI ✳</span>
          </span>
          <span className="hero-sticker hero-sticker-bottom" aria-hidden="true">COLOR<br />LOUDLY!</span>
          <span className="hero-side-note" aria-hidden="true">29°29' N / 34°31' E</span>
          {heroImages.length > 1 && (
            <div className="hero-carousel-controls">
              <button type="button" aria-label={content.heroPreviousSlide} onClick={() => changeSlide(-1)}>←</button>
              <div className="hero-carousel-dots" aria-label={content.heroSlideshowLabel}>
                {heroImages.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    aria-label={`${content.heroSlideLabel} ${index + 1}`}
                    aria-current={index === activeSlide ? 'true' : undefined}
                    onClick={() => setActiveSlide(index)}
                  />
                ))}
              </div>
              <button type="button" aria-label={content.heroNextSlide} onClick={() => changeSlide(1)}>→</button>
            </div>
          )}
        </div>
      </section>
      <div className="marquee-band" aria-hidden="true">
        <div className="marquee-content"><span>{content.marquee}</span><b>✳</b><span>{content.marquee}</span><b>✳</b></div>
      </div>
    </>
  );
};

export default Hero;
