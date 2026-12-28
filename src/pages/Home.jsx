import React from 'react';
import Header from '../components/Header';
import Hero from '../components/Hero';
import PageSections from '../components/PageSections';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import GreetingBar from '../components/GreetingBar';
import { useLanguage } from '../lib/LanguageContext';

const Home = () => {
  const { language } = useLanguage();

  return (
    <div className="portfolio-site bg-background text-text min-h-screen relative overflow-x-hidden" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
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
