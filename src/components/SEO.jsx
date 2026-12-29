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

    const title = titleOverride || content.seoTitle;
    const description = descriptionOverride || content.seoDescription;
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

    document.querySelector('meta[name="keywords"]')?.remove();

    upsertLink('icon', '/assets/favicon.svg');
    const ogImageUrl = imageOverride || new URL(siteAssets.socialThumbnailPath, baseUrl).toString();
    upsertMeta('property', 'og:image', ogImageUrl);
    if (!imageOverride) upsertMeta('property', 'og:image:type', 'image/jpeg');
    upsertMeta('property', 'og:type', typeOverride || 'website');
    upsertMeta('property', 'og:site_name', 'Sanad · Murals, Dahab');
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
    const socialUrls = [...new Set([
      ...(Array.isArray(settings.socialLinks) ? settings.socialLinks.map(link => link.url).filter(u => u && !/accounts\/onetap/i.test(u)) : []),
      'https://dailydahab.com/listing/mural-artist/',
      'https://www.facebook.com/sanadndahab',
      'https://www.tiktok.com/@sanadndahab',
    ])];
    const now = new Date();
    const upcomingMeetups = (Array.isArray(settings.meetups) ? settings.meetups : []).filter(m => {
      if (!m || m.visible === false || m.status === 'draft' || !m.date) return false;
      const end = new Date(`${m.date}T23:59:59`);
      return !Number.isNaN(end.getTime()) && end >= now;
    });
    const json = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "ProfessionalService",
          "@id": `${baseUrl}/#business`,
          "name": "Sanad",
          "alternateName": "Mahmoud Sanad",
          "url": `${baseUrl}/`,
          "image": ogImageUrl,
          "telephone": "+201060870151",
          "email": "sanadndahab@gmail.com",
          "description": description,
          "serviceType": [
            "Underwater and marine life murals",
            "Bedouin and bohemian wall decor",
            "Custom graffiti and calligraphy",
            "Large facade and building painting"
          ],
          "areaServed": [
            { "@type": "City", "name": "Dahab" },
            { "@type": "City", "name": "Nuweiba" },
            { "@type": "City", "name": "Sharm El Sheikh" },
            { "@type": "City", "name": "Cairo" }
          ],
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Dahab",
            "addressRegion": "South Sinai",
            "addressCountry": "EG"
          },
          "sameAs": socialUrls
        },
        ...upcomingMeetups.map(event => ({
          "@type": "Event",
          "name": event.title || 'Art meetup in Dahab',
          "startDate": event.date,
          "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
          "eventStatus": "https://schema.org/EventScheduled",
          "location": {
            "@type": "Place",
            "name": event.location || 'Dahab, South Sinai',
            "address": {
              "@type": "PostalAddress",
              "addressLocality": "Dahab",
              "addressRegion": "South Sinai",
              "addressCountry": "EG"
            }
          },
          "description": (event.description || 'Creative art meetup in Dahab, Egypt.').replace(/<[^>]*>/g, ''),
          "organizer": { "@type": "Person", "name": "Sanad", "url": `${baseUrl}/` }
        }))
      ]
    };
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
