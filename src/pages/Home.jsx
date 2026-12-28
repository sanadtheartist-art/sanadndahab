import React, { useRef } from 'react';
import Header from '../components/Header';
import Hero from '../components/Hero';
import PageSections from '../components/PageSections';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import GreetingBar from '../components/GreetingBar';
import { useLanguage } from '../lib/LanguageContext';
import { useScrollEffects } from '../lib/useScrollEffects';

const Home = () => {
  const { language } = useLanguage();
  const rootRef = useRef(null);
  useScrollEffects(rootRef);

  return (
    <div ref={rootRef} className="portfolio-site bg-background text-text min-h-screen relative overflow-x-hidden" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
      <div className="cinema-frame-corners" aria-hidden="true">
        <span /><span /><span /><span />
      </div>
      <SEO />
      <GreetingBar />
      <Header />
      <main id="main-content">
        <Hero />
        <PageSections />
      </main>
      <Footer />
    </div>
  );
};

export default Home;
