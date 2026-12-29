import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { BRAND_LOGO } from '../config/siteFacts';

const Header = () => {
  const { settings } = useSiteSettings();
  const { language, content, toggleLanguage } = useLanguage();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const isSectionPage = pathname.startsWith('/section/');

  const links = [
    { id: 'work', label: language === 'ar' ? 'الأعمال' : 'Work' },
    { id: 'shop', label: language === 'ar' ? 'اللوحات' : 'Shop' },
    { id: 'meetups', label: language === 'ar' ? 'اللقاءات' : 'Meetups' },
    { id: 'about', label: language === 'ar' ? 'عن سند' : 'About' },
    { id: 'contact', label: language === 'ar' ? 'تواصل' : 'Contact', primary: true },
  ];

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <nav className="site-nav wrap" aria-label={content.mainNavigation}>
        <a className="site-brand" href="/" aria-label={`${BRAND_LOGO} — home`}>
          <span className="site-brand-mark" aria-hidden="true">
            <img src="/assets/favicon.svg" alt="" width="35" height="35" />
          </span>
          <span>{language === 'ar' ? 'سند · جداريات، دهب' : BRAND_LOGO}</span>
        </a>
        <div id="site-nav-links" className={`site-nav-links ${menuOpen ? 'is-open' : ''}`}>
          {links.map(link => (
            <a
              key={link.id}
              className={link.primary ? 'site-nav-link site-nav-contact' : 'site-nav-link'}
              href={link.route || (isSectionPage ? `/section/${encodeURIComponent(link.id)}` : `/#${link.id}`)}
              onClick={closeMenu}
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            className="language-toggle"
            onClick={() => { toggleLanguage(); closeMenu(); }}
            aria-label={content.switchLanguage}
          >
            {content.switchLanguage}
          </button>
        </div>
        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen(open => !open)}
          aria-expanded={menuOpen}
          aria-controls="site-nav-links"
          aria-label={menuOpen ? content.closeMenu : content.openMenu}
        >
          <span />
          <span />
          <span />
        </button>
      </nav>
      <div className="scroll-reel-bar" aria-hidden="true" />
    </header>
  );
};

export default Header;
