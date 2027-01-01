import React, { useEffect } from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { siteAssets } from '../config/siteAssets';

const upsertMeta = (attribute, key, value) => {
  let meta = document.querySelector(`meta[${attribute}="${key}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attribute, key);
    document.head.appendChild(meta);
  }
  meta.content = value;
};

const upsertLink = (rel, href) => {
  let link = document.querySelector(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.href = href;
};

const SEO = ({ titleOverride, descriptionOverride, imageOverride, typeOverride }) => {
  const { settings, loading } = useSiteSettings();
  const { content, language } = useLanguage();

  useEffect(() => {
    if (loading || !settings) return;

    const title = titleOverride || content.seoTitle || 'Sanad | Egyptian Mural Artist in Dahab';
    const description = descriptionOverride || content.seoDescription || 'Sanad is an Egyptian mural artist based in Dahab, South Sinai. He paints custom walls, murals, and original artwork for homes, cafés, camps, and businesses in Dahab and across Egypt.';
    const baseUrl = (settings.canonicalUrl || window.location.origin).replace(/\/$/, '');
    const currentUrl = `${baseUrl}${window.location.pathname}`;
    document.title = title;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = 'description';
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = description;

    document.querySelectorAll('meta[name="keywords"]').forEach(meta => meta.remove());

    upsertLink('icon', siteAssets.faviconPath);
    const ogImageUrl = imageOverride || new URL(siteAssets.socialThumbnailPath, baseUrl).toString();
    upsertMeta('property', 'og:image', ogImageUrl);
    if (!imageOverride) upsertMeta('property', 'og:image:type', 'image/jpeg');
    upsertMeta('property', 'og:type', typeOverride || 'website');
    upsertMeta('property', 'og:site_name', 'SANADNDAHAB');
    upsertMeta('property', 'og:url', currentUrl);
    upsertMeta('property', 'og:locale', language === 'ar' ? 'ar_EG' : 'en_US');
    upsertMeta('property', 'og:locale:alternate', language === 'ar' ? 'en_US' : 'ar_EG');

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
    ogDesc.content = description;

    let twCard = document.querySelector('meta[name="twitter:card"]');
    if (!twCard) {
      twCard = document.createElement('meta');
      twCard.name = 'twitter:card';
      document.head.appendChild(twCard);
    }
    twCard.content = 'summary_large_image';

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
    twDesc.content = description;
    upsertMeta('name', 'twitter:image', ogImageUrl);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = currentUrl;

    let ld = document.getElementById('site-json-ld');
    const whatsappUrl = settings.socialLinks?.find(link => link.label?.toLowerCase().includes('whatsapp'))?.url || '';
    const phone = whatsappUrl.match(/wa\.me\/(\d+)/i)?.[1];
    const socialUrls = Array.isArray(settings.socialLinks)
      ? settings.socialLinks.map(link => link.url).filter(Boolean)
      : [];
    const json = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "name": "SANADNDAHAB",
          "url": baseUrl,
          "inLanguage": ["en", "ar-EG"]
        },
        {
          "@type": "Person",
          "name": 'Sanad',
          "jobTitle": 'Artist, muralist, painter, portrait artist, and illustrator',
          "description": description,
          "knowsLanguage": ['en', 'ar-EG'],
          "knowsAbout": [
            'Artist in Egypt', 'Mural artist in Egypt', 'Mural painting', 'Street art', 'Portrait painting', 'Portrait artist', 'Canvas painting', 'Custom paintings', 'Illustration', 'Original artwork', 'Dahab', 'South Sinai', 'Egyptian art',
            'فنان ورسام جداريات في دهب ومصر', 'رسام بورتريه ولوحات في مصر', 'لوحات كانفس حسب الطلب',
            'художник в Египте', 'художник-муралист в Дахабе', 'портреты и картины на заказ',
            '埃及艺术家', '埃及达哈卜壁画艺术家', '定制肖像画和油画',
            'artiste en Égypte', 'artiste muraliste en Égypte', 'portraits et peintures sur toile',
            'Künstler in Ägypten', 'Wandmaler in Ägypten', 'Porträts und Leinwandbilder',
            'artista in Egitto', 'artista muralista in Egitto', 'ritratti e dipinti su tela',
            'художник у Єгипті', 'художник-мураліст у Єгипті', 'портрети та картини на полотні',
            'artista en Egipto', 'artista muralista en Egipto', 'retratos y pinturas sobre lienzo'
          ],
          "sameAs": socialUrls,
          "url": baseUrl,
          "@id": `${baseUrl}/#artist`,
        },
        {
          "@type": "ProfessionalService",
          "@id": `${baseUrl}/#mural-service`,
          "name": "Sanad | Mural Artist in Dahab",
          "alternateName": "Mahmoud Sanad",
          "provider": { "@id": `${baseUrl}/#artist` },
          "image": ogImageUrl,
          "description": description,
          "serviceType": ['Mural painting', 'Custom wall paintings', 'Street art', 'Graffiti', 'Portrait painting', 'Canvas painting', 'Custom paintings and drawings', 'Illustration', 'Original artwork commissions'],
          "areaServed": [
            { "@type": "City", "name": "Dahab" },
            { "@type": "City", "name": "Nuweiba" },
            { "@type": "City", "name": "Sharm El Sheikh" },
            { "@type": "City", "name": "Taba" },
            { "@type": "City", "name": "Saint Catherine" },
            { "@type": "AdministrativeArea", "name": "South Sinai, Egypt" },
            { "@type": "Country", "name": "Egypt" }
          ],
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Dahab",
            "addressRegion": "South Sinai",
            "addressCountry": "EG"
          },
          "telephone": "+201060870151",
          "email": "sanadndahab@gmail.com",
          "url": "https://sanadndahab.com",
          "sameAs": ["https://dailydahab.com/listing/mural-artist/"]
        }
      ]
    };
    if (phone) json['@graph'][1].telephone = `+${phone}`;
    const faqItems = Array.isArray(settings.faqs)
      ? settings.faqs.filter(item => item?.visible !== false && (item.question || item.questionAr) && (item.answer || item.answerAr))
      : [];
    if (settings.faqEnabled !== false && faqItems.length) {
      json['@graph'].push({
        "@type": "FAQPage",
        "mainEntity": faqItems.map(item => ({
          "@type": "Question",
          "name": language === 'ar' ? (item.questionAr || item.question) : (item.question || item.questionAr),
          "acceptedAnswer": {
            "@type": "Answer",
            "text": language === 'ar' ? (item.answerAr || item.answer) : (item.answer || item.answerAr)
          }
        }))
      });
    }
    if (!ld) {
      ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.id = 'site-json-ld';
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify(json);

  }, [settings, loading, content, language, titleOverride, descriptionOverride, imageOverride, typeOverride]);

  return null;
};

export default SEO;
