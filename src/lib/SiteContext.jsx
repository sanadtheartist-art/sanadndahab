import React, { createContext, useContext, useState, useEffect } from 'react';
import { siteSettings } from '../config/siteSettings';

const SiteContext = createContext();

const normalizeSocialLinks = links => (Array.isArray(links) ? links : [])
  .map(link => {
    if (link?.label?.toLowerCase().includes('instagram') && /\/accounts\//i.test(link.url || '')) {
      return { ...link, url: 'https://www.instagram.com/sanadndahab/' };
    }
    return link;
  })
  .filter(link => typeof link?.url === 'string' && /^https?:\/\//i.test(link.url));

export const useSiteSettings = () => useContext(SiteContext);

// Mirror the applyTheme() function from the original rfrns/index.html
function applyTheme(theme = {}) {
  const root = document.documentElement;
  if (theme.bg) root.style.setProperty('--bg', theme.bg);
  if (theme.surface) root.style.setProperty('--surface', theme.surface);
  if (theme.surface2) root.style.setProperty('--surface-2', theme.surface2);
  if (theme.text) root.style.setProperty('--text', theme.text);
  if (theme.dim) root.style.setProperty('--dim', theme.dim);
  if (theme.accent) {
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--accent-dim', theme.accent + '26');
  }
  if (theme.fontDisplay) root.style.setProperty('--font-display', `'${theme.fontDisplay}', Georgia, serif`);
  if (theme.fontBody) root.style.setProperty('--font-body', `'${theme.fontBody}', system-ui, sans-serif`);
  if (theme.radius != null) root.style.setProperty('--card-radius', theme.radius + 'px');
  if (theme.baseSize) root.style.setProperty('--base-size', theme.baseSize + 'px');
  if (theme.weightDisplay) root.style.setProperty('--weight-display', theme.weightDisplay);
  if (theme.weightBody) root.style.setProperty('--weight-body', theme.weightBody);
  if (theme.headingSpacing != null) root.style.setProperty('--heading-spacing', theme.headingSpacing + 'px');
  if (theme.bodySpacing != null) root.style.setProperty('--body-spacing', theme.bodySpacing + 'px');

  // Also apply dynamic Google Font if fontDisplay or fontBody changed
  const fonts = [theme.fontDisplay, theme.fontBody].filter(Boolean);
  if (fonts.length) {
    const existingLink = document.getElementById('dynamic-font-link');
    const query = fonts.map(f => `family=${encodeURIComponent(f)}:wght@300;400;500;600`).join('&');
    const href = `https://fonts.googleapis.com/css2?${query}&display=swap`;
    if (existingLink) {
      existingLink.href = href;
    } else {
      const link = document.createElement('link');
      link.id = 'dynamic-font-link';
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }
    // Add preconnect hints for Google Fonts to improve LCP
    if (!document.querySelector('link[rel="preconnect"][href="https://fonts.gstatic.com"]')) {
      const p = document.createElement('link');
      p.rel = 'preconnect';
      p.href = 'https://fonts.gstatic.com';
      p.crossOrigin = '';
      document.head.appendChild(p);
    }
    if (!document.querySelector('link[rel="preconnect"][href="https://fonts.googleapis.com"]')) {
      const p2 = document.createElement('link');
      p2.rel = 'preconnect';
      p2.href = 'https://fonts.googleapis.com';
      document.head.appendChild(p2);
    }
  }

  // heroTint CSS injection
  if (theme.heroTint) {
    let style = document.getElementById('hero-tint-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'hero-tint-style';
      document.head.appendChild(style);
    }
    style.textContent = `.hero-bg::after { background: linear-gradient(to top, ${theme.heroTint} 0%, color-mix(in srgb, ${theme.heroTint}, transparent 28%) 24%, transparent 68%) !important; }`;
  }
}

export const SiteProvider = ({ children }) => {
  const [settings, setSettings] = useState(siteSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    const connect = async () => {
      try {
        const [{ doc, onSnapshot }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('./firebase'),
        ]);
        if (cancelled) return;
        unsubscribe = onSnapshot(doc(db, 'settings', 'global'), docSnap => {
          const currentSettings = docSnap.exists()
            ? { ...siteSettings, ...docSnap.data() }
            : { ...siteSettings };
          currentSettings.socialLinks = normalizeSocialLinks(currentSettings.socialLinks);
          setSettings(currentSettings);
          setLoading(false);

          if (currentSettings.theme) applyTheme(currentSettings.theme);

          const heroUrl = currentSettings.heroImage || currentSettings.theme?.heroImage || currentSettings.ogImage || currentSettings.aboutImage;
          if (heroUrl) {
            const existing = document.querySelector('link[rel="preload"][data-hero-preload]');
            if (existing) {
              existing.href = heroUrl;
            } else {
              const link = document.createElement('link');
              link.rel = 'preload';
              link.as = 'image';
              link.setAttribute('data-hero-preload', '1');
              link.href = heroUrl;
              link.setAttribute('fetchpriority', 'high');
              document.head.appendChild(link);
            }
          }
        }, error => {
          console.error('Error fetching settings:', error);
          setLoading(false);
        });
      } catch (error) {
        console.error('Could not initialize site settings:', error);
        if (!cancelled) setLoading(false);
      }
    };
    const supportsIdleCallback = typeof window.requestIdleCallback === 'function';
    const connectTask = supportsIdleCallback
      ? window.requestIdleCallback(connect, { timeout: 1200 })
      : window.setTimeout(connect, 350);
    return () => {
      cancelled = true;
      if (supportsIdleCallback) window.cancelIdleCallback?.(connectTask);
      else window.clearTimeout(connectTask);
      unsubscribe();
    };
  }, []);

  return (
    <SiteContext.Provider value={{ settings, loading }}>
      {children}
    </SiteContext.Provider>
  );
};
