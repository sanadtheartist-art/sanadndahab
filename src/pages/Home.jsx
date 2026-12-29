import React, { useEffect, useRef } from 'react';
import Header from '../components/Header';
import Hero from '../components/Hero';
import PortfolioGallery from '../components/PortfolioGallery';
import CommissionSection from '../components/CommissionSection';
import AboutSection from '../components/AboutSection';
import ArtShopSection from '../components/ArtShopSection';
import MeetupSection from '../components/MeetupSection';
import ContactSection from '../components/ContactSection';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import GreetingBar from '../components/GreetingBar';
import { useLanguage } from '../lib/LanguageContext';
import { useScrollEffects } from '../lib/useScrollEffects';
import { ARABIC_PUBLISHED, arabicDraftStrings } from '../config/arabicDraftStrings';

/**
 * Exact homepage order requested:
 * 1. Hero -> 2. Selected murals -> 3. How a commission works ->
 * 4. About me -> 5. Art for sale -> 6. Meetups -> 7. Contact
 */
const Home = ({ forceLanguage }) => {
  const { language, setLanguage } = useLanguage();
  const activeLanguage = forceLanguage || language;
  const rootRef = useRef(null);
  useScrollEffects(rootRef);

  useEffect(() => {
    if (forceLanguage && setLanguage && language !== forceLanguage) {
      setLanguage(forceLanguage);
    }
  }, [forceLanguage, language, setLanguage]);

  // Keep unpublished /ar/ draft non-indexed even on client-side navigation
  useEffect(() => {
    if (activeLanguage !== 'ar' || ARABIC_PUBLISHED) return undefined;
    let robots = document.querySelector('meta[name="robots"]');
    const prev = robots?.content || 'index, follow, max-image-preview:large';
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex, nofollow';
    return () => {
      if (robots) robots.content = prev;
    };
  }, [activeLanguage]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        {activeLanguage === 'ar' ? 'انتقل إلى المحتوى الرئيسي' : 'Skip to main content'}
      </a>
      <div
        ref={rootRef}
        className="portfolio-site bg-background text-text min-h-screen relative overflow-x-hidden"
        dir={activeLanguage === 'ar' ? 'rtl' : 'ltr'}
        lang={activeLanguage === 'ar' ? 'ar' : 'en'}
      >
        <SEO />
        {activeLanguage === 'ar' && !ARABIC_PUBLISHED && (
          <aside className="greeting-bar" role="note">
            <p>{arabicDraftStrings.draftNotice}</p>
          </aside>
        )}
        <GreetingBar />
        <Header />
        <main id="main-content">
          <Hero />
          <PortfolioGallery sectionId="work" />
          <CommissionSection />
          <AboutSection sectionId="about" />
          <ArtShopSection />
          <MeetupSection />
          <ContactSection sectionId="contact" />
        </main>
        <Footer />
      </div>
    </>
  );
};

export default Home;
