import { useLanguage } from '../lib/LanguageContext';

/**
 * Lightweight inline suspense fallback — never blocks the viewport with a full-screen loader.
 */
const LoadingScreen = () => {
  const { content, language } = useLanguage();

  return (
    <div
      className="portfolio-site wrap"
      style={{ paddingBlock: '64px', textAlign: 'center' }}
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      lang={language === 'ar' ? 'ar' : 'en'}
      role="status"
      aria-live="polite"
    >
      <p className="empty-state">{content.loading}…</p>
    </div>
  );
};

export default LoadingScreen;
