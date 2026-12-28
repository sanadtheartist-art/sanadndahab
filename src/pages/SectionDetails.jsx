import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { getPageSections } from '../components/PageSections';
import PageSections from '../components/PageSections';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../components/SEO';

const getSectionCopy = (sectionId, section, content) => {
  if (section) {
    if (section.type === 'custom') {
      return {
        title: section.customTitle || section.customLabel || sectionId,
        description: section.customSubtitle || section.customBody?.replace(/<[^>]*>/g, ' ').slice(0, 240) || '',
      };
    }
    if (section.type === 'about') return { title: content.aboutTitle, description: content.aboutText };
    if (section.type === 'works') return { title: content.worksTitle, description: content.worksSubtitle };
    if (section.type === 'contact') return { title: content.contactTitle, description: content.contactText };
    if (section.type === 'stats') return { title: section.title || section.label || content.aboutTitle, description: section.description || '' };
  }

  const builtIn = {
    'art-shop': [content.shopTitle, content.shopIntro],
    meetups: [content.meetupTitle, content.meetupIntro],
    faq: [content.faqTitle, content.faqIntro],
    'support-artist': [content.supportTitle, content.supportText],
  }[sectionId];

  return builtIn ? { title: builtIn[0], description: builtIn[1] } : { title: sectionId, description: '' };
};

const SectionDetailsPage = () => {
  const { sectionId } = useParams();
  const { settings, loading } = useSiteSettings();
  const { language, content } = useLanguage();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [sectionId]);

  const sections = getPageSections(settings || {});
  const configuredSection = sections.find(section => section.id === sectionId && section.enabled !== false);
  const builtInSection = ['art-shop', 'meetups'].includes(sectionId)
    || (sectionId === 'faq' && settings?.faqEnabled !== false && settings?.faqs?.some(item => item?.visible !== false && (item.question || item.questionAr) && (item.answer || item.answerAr)))
    || (sectionId === 'support-artist' && (
      settings?.supportArtistUrl
      || settings?.supportMethods?.some(method => method?.enabled !== false && method?.label && method?.destination)
    ));
  const available = Boolean(configuredSection || builtInSection);
  const { title, description } = getSectionCopy(sectionId, configuredSection, content);

  return (
    <div className="portfolio-site section-detail-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
      <SEO titleOverride={`${title} · SANADNDAHAB`} descriptionOverride={description || title} />
      <Header />
      <main>
        {loading ? (
          <p className="empty-state wrap">{content.loading}…</p>
        ) : !available ? (
          <div className="item-detail-not-found wrap">
            <h1>{content.pageNotFound}</h1>
            <Link className="button button-orange" to="/">{content.returnHome} <span aria-hidden="true">↗</span></Link>
          </div>
        ) : (
          <>
            <header className="section-detail-heading wrap">
              <p className="eyebrow">{language === 'ar' ? 'قسم من الموقع' : 'FROM THE PORTFOLIO'}</p>
              <h1>{title}</h1>
              {description && <p>{description}</p>}
            </header>
            <PageSections onlySectionId={sectionId} />
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default SectionDetailsPage;
