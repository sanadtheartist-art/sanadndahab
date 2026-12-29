import React, { useRef } from 'react';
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

/**
 * Exact homepage order requested:
 * 1. Hero -> 2. Selected murals -> 3. How a commission works ->
 * 4. About me -> 5. Art for sale -> 6. Meetups -> 7. Contact
 * (Testimonials omitted until real ones are provided; tracked in TODO-FOR-SANAD.md.)
 */
const Home = () => {
  const { language } = useLanguage();
  const rootRef = useRef(null);
  useScrollEffects(rootRef);

  return (
    <>
      <a className="skip-link" href="#main-content">
        {language === 'ar' ? 'انتقل إلى المحتوى الرئيسي' : 'Skip to main content'}
      </a>
      <div
        ref={rootRef}
        className="portfolio-site bg-background text-text min-h-screen relative overflow-x-hidden"
        dir={language === 'ar' ? 'rtl' : 'ltr'}
        lang={language === 'ar' ? 'ar' : 'en'}
      >
        <SEO />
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
