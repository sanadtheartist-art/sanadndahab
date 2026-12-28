import React, { useEffect, useState } from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';

const Hero = () => {
  const { settings } = useSiteSettings();
  const { content } = useLanguage();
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
    ? Math.min(configuredInterval, 30) * 1000
    : 7000;
  const [activeSlide, setActiveSlide] = useState(0);
  const [autoPaused, setAutoPaused] = useState(false);
  const portfolioId = settings?.pageSections?.find(section => section.type === 'works')?.id || 'works';
  const heroImage = heroImages[activeSlide % Math.max(heroImages.length, 1)];

  useEffect(() => {
    setActiveSlide(0);
  }, [heroImageKey]);

  useEffect(() => {
    if (
      heroImageCount < 2
      || autoPaused
      || (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide(current => (current + 1) % heroImageCount);
    }, slideInterval);
    return () => window.clearInterval(timer);
  }, [heroImageCount, heroImageKey, slideInterval, autoPaused]);

  const changeSlide = direction => {
    setActiveSlide(current => (current + direction + heroImages.length) % heroImages.length);
  };

  return (
    <>
      <section className="hero-section wrap" id="top" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">{content.heroEyebrow}</p>
          <h1 id="hero-title">{content.heroTitleTop}<br /><span>{content.heroTitleAccent}</span></h1>
          <p className="hero-description">{content.heroSubtitle}</p>
          <div className="hero-actions">
            <a className="button button-orange" href={`#${portfolioId}`}>{content.heroWorks}<span aria-hidden="true">↘</span></a>
            <a className="button button-outline" href="#art-shop">{content.heroShop}<span aria-hidden="true">↗</span></a>
          </div>
          <p className="hero-location"><span aria-hidden="true">✳</span> {content.location}</p>
        </div>
        <div
          className="hero-visual"
          role={heroImages.length > 1 ? 'group' : undefined}
          aria-label={heroImages.length > 1 ? content.heroSlideshowLabel : undefined}
          onMouseEnter={() => setAutoPaused(true)}
          onMouseLeave={() => setAutoPaused(false)}
        >
          <div className="hero-art-backdrop" aria-hidden="true" />
          {heroImage ? (
            <img
              key={heroImage}
              className="hero-photo"
              src={heroImage}
              alt={content.heroImageAlt}
              fetchPriority={activeSlide === 0 ? 'high' : 'auto'}
              onError={event => { event.currentTarget.style.visibility = 'hidden'; }}
            />
          ) : (
            <div className="hero-photo hero-photo-empty" aria-hidden="true">
              <span>✳</span><strong>DAHAB<br />ON THE WALL</strong>
            </div>
          )}
          <span className="hero-sticker hero-sticker-top" aria-hidden="true">ART<br />FROM<br />SINAI ✳</span>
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
