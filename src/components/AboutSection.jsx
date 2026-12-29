import React from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import ResponsiveImage from './ResponsiveImage';

const AboutSection = ({ sectionId = 'about' }) => {
  const { settings } = useSiteSettings();
  const { language, content } = useLanguage();
  const image = settings?.aboutImages?.[0] || settings?.aboutImage || settings?.heroImage;

  return (
    <section className="about-section wrap" id={sectionId} aria-labelledby="about-title">
      <div className="about-image-wrap" data-reveal="pop">
        <span className="studio-tape studio-tape-tl" aria-hidden="true" />
        <span className="studio-tape studio-tape-br" aria-hidden="true" />
        {image ? (
          <ResponsiveImage
            src={image}
            alt={content.aboutImageAlt}
            sizes="(max-width: 800px) 100vw, 40vw"
            breakpoints={[320, 480, 640, 900, 1200]}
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
        <p className="about-links">
          <a className="text-link" href="#works">{language === 'ar' ? 'شوف الجداريات' : 'View mural projects'} <span aria-hidden="true">↗</span></a>
          <a className="text-link" href="#contact">{language === 'ar' ? 'اطلب عرض سعر' : 'Ask for a mural quote'} <span aria-hidden="true">↗</span></a>
        </p>
      </div>
    </section>
  );
};

export default AboutSection;
