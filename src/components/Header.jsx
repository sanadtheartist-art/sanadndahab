import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { siteAssets } from '../config/siteAssets';

const Header = () => {
  const { settings } = useSiteSettings();
  const { language, content, toggleLanguage } = useLanguage();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const isSectionPage = pathname.startsWith('/section/');

  const sections = settings?.pageSections || [];
  const sectionId = (type, fallback) => sections.find(section => section.type === type)?.id || fallback;
  const links = [
    { id: sectionId('works', 'works'), label: content.navWorks },
    { id: 'art-shop', label: content.navArt },
    { id: 'meetups', label: content.navMeetups },
    ...(settings?.blogEnabled === false ? [] : [{ id: 'blog', label: content.navBlog, route: '/blog' }]),
    { id: sectionId('about', 'about'), label: content.navAbout },
    { id: sectionId('contact', 'contact'), label: content.navContact, primary: true },
  ];

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <nav className="site-nav wrap" aria-label={content.mainNavigation}>
        <a className="site-brand" href="/" aria-label={`${settings?.artistName || 'Sanad'} — home`}>
          <span className="site-brand-mark" aria-hidden="true">
            <img src={siteAssets.faviconPath} alt="" />
          </span>
          <span>{settings?.artistName || 'SANAD'}</span>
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
