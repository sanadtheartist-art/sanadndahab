import React from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';

const AboutSection = ({ sectionId = 'about' }) => {
  const { settings } = useSiteSettings();
  const { content } = useLanguage();
  const image = settings?.aboutImages?.[0] || settings?.aboutImage || settings?.heroImage;

  return (
    <section className="about-section wrap" id={sectionId} aria-labelledby="about-title">
      <div className="about-image-wrap" data-reveal="pop">
        <span className="studio-tape studio-tape-tl" aria-hidden="true" />
        <span className="studio-tape studio-tape-br" aria-hidden="true" />
        {image ? (
          <img
            src={image}
            alt={content.aboutImageAlt}
            loading="lazy"
            decoding="async"
            onError={event => { event.currentTarget.style.visibility = 'hidden'; }}
          />
        ) : (
          <div className="about-image-empty" aria-hidden="true">S✳</div>
        )}
        <span className="about-image-label">{content.location}</span>
      </div>
      <div className="about-copy" data-reveal="true" style={{ '--reveal-delay': '100ms' }}>
        <p className="eyebrow">{content.aboutLabel}</p>
        <h2 id="about-title">{content.aboutTitle}</h2>
        <p className="about-lead">{content.aboutLead}</p>
        <p>{content.aboutText}</p>
      </div>
    </section>
  );
};

export default AboutSection;
