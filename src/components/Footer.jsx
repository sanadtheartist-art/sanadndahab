import React from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { siteAssets } from '../config/siteAssets';
import ShareLinkButton from './ShareLinkButton';

const Footer = () => {
  const { settings } = useSiteSettings();
  const { language, content } = useLanguage();
  const year = new Date().getFullYear();
  const name = settings?.artistName || 'SANAD';
  const socials = (settings?.socialLinks || []).filter(link => link.url);

  return (
    <footer className="site-footer">
      <div className="footer-inner wrap">
        <a className="site-brand" href="/#top">
          <span className="site-brand-mark" aria-hidden="true">
            <img src={siteAssets.faviconPath} alt="" />
          </span>
          <span>{name}</span>
        </a>
        <div className="footer-location">
          <span>{content.footerTagline}</span>
          <span>© {year} {content.footerRights}</span>
        </div>
        <div className="footer-socials">
          <ShareLinkButton type="home" language={language} />
          {socials.map((link, index) => (
            <a key={`${link.label}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
