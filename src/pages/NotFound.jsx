import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/LanguageContext';
import { ShockedStar } from '../components/CartoonAccents';

const NotFound = () => {
  const { content, language } = useLanguage();

  return (
    <div
      className="portfolio-site not-found-page"
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      lang={language === 'ar' ? 'ar-EG' : 'en'}
    >
      <header className="not-found-header">
        <Link to="/" className="not-found-brand"><span aria-hidden="true">✳</span> SANADNDAHAB</Link>
        <span className="not-found-index">ERROR / 404</span>
      </header>
      <main className="not-found-content">
        <div className="not-found-card">
          <ShockedStar />
          <p className="eyebrow">{content.pageNotFound}</p>
          <div className="not-found-number" aria-hidden="true">404</div>
          <h1>{content.pageNotFound}</h1>
          <p className="not-found-message">{content.pageNotFoundText}</p>
          <Link className="button button-orange" to="/">
            {content.returnHome}<span aria-hidden="true">↗</span>
          </Link>
        </div>
      </main>
      <footer className="not-found-footer">{content.footerTagline}</footer>
    </div>
  );
};

export default NotFound;
