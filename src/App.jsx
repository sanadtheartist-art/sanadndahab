import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { SiteProvider, useSiteSettings } from './lib/SiteContext';
import Home from './pages/Home';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';
import ProjectDetails from './pages/ProjectDetails';
import { LanguageProvider, useLanguage } from './lib/LanguageContext';

// Inner component to consume useSiteSettings context
const AppContent = () => {
  const { loading } = useSiteSettings();
  const { content, language } = useLanguage();

  // Premium Global Loading State
  if (loading) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center z-[9999]" style={{ background: '#f5efdf', color: '#171718' }} dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <div className="relative flex items-center justify-center w-24 h-24 mb-6">
          <div className="absolute inset-0 border-2 rounded-full" style={{ borderColor: '#17171822' }}></div>
          <div className="absolute inset-0 border-2 rounded-full border-t-transparent animate-spin" style={{ borderColor: '#ff6138', borderTopColor: 'transparent' }}></div>
        </div>
        <p className="text-sm tracking-[0.2em] uppercase animate-pulse">{content.loading}</p>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/project/:id" element={<ProjectDetails />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
};

function App() {
  return (
    <LanguageProvider>
      <SiteProvider>
        <AppContent />
      </SiteProvider>
    </LanguageProvider>
  );
}

export default App;
