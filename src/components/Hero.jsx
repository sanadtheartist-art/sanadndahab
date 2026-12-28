import React from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';

const Hero = () => {
  const { settings } = useSiteSettings();
  const { content } = useLanguage();
  const heroImage = settings?.heroImage || settings?.heroImages?.[0] || settings?.aboutImages?.[0] || settings?.aboutImage;
  const portfolioId = settings?.pageSections?.find(section => section.type === 'works')?.id || 'works';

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
      <div className="hero-visual">
        <div className="hero-art-backdrop" aria-hidden="true" />
        {heroImage ? (
          <img
            className="hero-photo"
            src={heroImage}
            alt={content.heroImageAlt}
            fetchPriority="high"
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
      </div>
    </section>
    <div className="marquee-band" aria-hidden="true">
      <div className="marquee-content"><span>{content.marquee}</span><b>✳</b><span>{content.marquee}</span><b>✳</b></div>
    </div>
    </>
  );
};

export default Hero;
