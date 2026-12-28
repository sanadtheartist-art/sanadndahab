import React, { useEffect } from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';

const SEO = () => {
  const { settings, loading } = useSiteSettings();
  const { content, language } = useLanguage();

  useEffect(() => {
    if (loading || !settings) return;

    const title = content.seoTitle;
    document.title = title;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = 'description';
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = content.seoDescription;

    let keywordsMeta = document.querySelector('meta[name="keywords"]');
    if (!keywordsMeta) {
      keywordsMeta = document.createElement('meta');
      keywordsMeta.name = 'keywords';
      document.head.appendChild(keywordsMeta);
    }
    keywordsMeta.content = content.seoKeywords;

    if (settings.faviconUrl) {
      let icon = document.querySelector('link[rel="icon"]');
      if (!icon) {
        icon = document.createElement('link');
        icon.rel = 'icon';
        document.head.appendChild(icon);
      }
      
      let appleIcon = document.querySelector('link[rel="apple-touch-icon"]');
      if (!appleIcon) {
        appleIcon = document.createElement('link');
        appleIcon.rel = 'apple-touch-icon';
        document.head.appendChild(appleIcon);
      }

      // upgrade URL
      let fv = settings.faviconUrl;
      if (/googleusercontent\.com|ggpht\.com/i.test(fv)) {
        fv = fv.replace(/=s\d+[^&]*/gi, '').replace(/=w\d+[^&]*/gi, '') + '=s128';
      }
      icon.href = fv;
      
      let appleFv = settings.faviconUrl;
      if (/googleusercontent\.com|ggpht\.com/i.test(appleFv)) {
        appleFv = appleFv.replace(/=s\d+[^&]*/gi, '').replace(/=w\d+[^&]*/gi, '') + '=s180';
      }
      appleIcon.href = appleFv;
    }

    if (settings.ogImage) {
      let ogImage = document.querySelector('meta[property="og:image"]');
      if (!ogImage) {
        ogImage = document.createElement('meta');
        ogImage.setAttribute('property', 'og:image');
        document.head.appendChild(ogImage);
      }
      
      let ogv = settings.ogImage;
      if (/googleusercontent\.com|ggpht\.com/i.test(ogv)) {
        ogv = ogv.replace(/=s\d+[^&]*/gi, '').replace(/=w\d+[^&]*/gi, '') + '=s1200';
      }
      ogImage.content = ogv;
    }

    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (!ogTitle) {
      ogTitle = document.createElement('meta');
      ogTitle.setAttribute('property', 'og:title');
      document.head.appendChild(ogTitle);
    }
    ogTitle.content = title;

    let ogDesc = document.querySelector('meta[property="og:description"]');
    if (!ogDesc) {
      ogDesc = document.createElement('meta');
      ogDesc.setAttribute('property', 'og:description');
      document.head.appendChild(ogDesc);
    }
    ogDesc.content = content.seoDescription;

    let twCard = document.querySelector('meta[name="twitter:card"]');
    if (!twCard) {
      twCard = document.createElement('meta');
      twCard.name = 'twitter:card';
      document.head.appendChild(twCard);
    }
    twCard.content = settings.ogImage ? 'summary_large_image' : 'summary';

    let twTitle = document.querySelector('meta[name="twitter:title"]');
    if (!twTitle) {
      twTitle = document.createElement('meta');
      twTitle.name = 'twitter:title';
      document.head.appendChild(twTitle);
    }
    twTitle.content = title;

    let twDesc = document.querySelector('meta[name="twitter:description"]');
    if (!twDesc) {
      twDesc = document.createElement('meta');
      twDesc.name = 'twitter:description';
      document.head.appendChild(twDesc);
    }
    twDesc.content = content.seoDescription;

    if (settings.canonicalUrl) {
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      const baseUrl = settings.canonicalUrl.replace(/\/$/, ''); // Remove trailing slash
      canonical.href = `${baseUrl}${window.location.pathname}`;
    }

    let ld = document.getElementById('site-json-ld');
    const baseUrl = settings.canonicalUrl ? settings.canonicalUrl.replace(/\/$/, '') : window.location.origin;
    const currentUrl = `${baseUrl}${window.location.pathname}`;
    const whatsappUrl = settings.socialLinks?.find(link => link.label?.toLowerCase().includes('whatsapp'))?.url || '';
    const phone = whatsappUrl.match(/wa\.me\/(\d+)/i)?.[1];
    const json = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Person",
          "name": 'Sanad',
          "description": content.seoDescription,
          "knowsLanguage": language === 'ar' ? 'ar-EG' : 'en',
          "url": currentUrl,
        },
        {
          "@type": "LocalBusiness",
          "name": settings.artistName || "SANADNDAHAB Murals",
          "image": settings.ogImage || `${baseUrl}/favicon.svg`,
          "description": content.seoDescription,
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Dahab",
            "addressRegion": "South Sinai Governorate",
            "addressCountry": "EG"
          },
          "url": currentUrl,
          "priceRange": "$$"
        }
      ]
    };
    if (phone) json['@graph'][1].telephone = `+${phone}`;
    if (!ld) {
      ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.id = 'site-json-ld';
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify(json);

  }, [settings, loading, content, language]);

  return null;
};

export default SEO;
