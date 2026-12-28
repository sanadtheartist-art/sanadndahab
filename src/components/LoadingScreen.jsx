import { useLanguage } from '../lib/LanguageContext';

const LoadingScreen = () => {
  const { content, language } = useLanguage();

  return (
    <div
      className="portfolio-site site-loading-screen"
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      lang={language === 'ar' ? 'ar-EG' : 'en'}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="loading-iris" aria-hidden="true">
        <span className="loading-iris-ring" />
        <span className="loading-iris-cross" />
        <span className="loading-mark">✳</span>
      </div>
      <span className="loading-progress" aria-hidden="true"><span /></span>
      <p className="loading-label">{content.loading}</p>
    </div>
  );
};

export default LoadingScreen;
