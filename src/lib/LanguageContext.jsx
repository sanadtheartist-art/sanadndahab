import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { siteContent } from '../config/siteContent';

const LanguageContext = createContext(null);

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    if (typeof window === 'undefined') return 'en';
    if (window.location.pathname === '/ar' || window.location.pathname.startsWith('/ar/')) {
      return 'ar';
    }
    try {
      return window.localStorage.getItem('site-language') === 'ar' ? 'ar' : 'en';
    } catch (error) {
      console.warn('Could not read the saved site language:', error);
      return 'en';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language === 'ar' ? 'ar' : 'en';
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem('site-language', language);
    } catch (error) {
      console.warn('Could not save the selected site language:', error);
    }
  }, [language]);

  const value = useMemo(() => ({
    language,
    content: siteContent[language],
    setLanguage,
    toggleLanguage: () => setLanguage(current => current === 'en' ? 'ar' : 'en'),
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};
