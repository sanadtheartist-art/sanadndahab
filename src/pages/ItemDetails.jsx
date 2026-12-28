import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { formatEventDate, formatPrice, getLocalizedValue, withWhatsAppMessage } from '../lib/contentUtils';
import { siteAssets } from '../config/siteAssets';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import ResponsiveImage from '../components/ResponsiveImage';
import ShareLinkButton from '../components/ShareLinkButton';

const getShareId = (item, index, fallback) => (
  String(item.id || item.title || item.titleAr || `${fallback}-${index}`)
);

const ItemNotFound = ({ title, language }) => (
  <div className="item-detail-not-found wrap">
    <h1>{title}</h1>
    <Link className="button button-orange" to="/">
      {language === 'ar' ? 'العودة للرئيسية' : 'Back to the home page'} <span aria-hidden="true">↗</span>
    </Link>
  </div>
);

export const ArtworkDetailsPage = () => {
  const { id } = useParams();
  const { settings, loading } = useSiteSettings();
  const { language, content } = useLanguage();
  const artworks = Array.isArray(settings?.artworks) ? settings.artworks : [];
  const artwork = artworks.find((item, index) => (
    getShareId(item, index, 'artwork') === id
    && item.visible !== false
    && item.status !== 'draft'
  ));
  const title = artwork ? getLocalizedValue(artwork, 'title', language) : content.pieceNotFound || content.pageNotFound;
  const description = artwork ? getLocalizedValue(artwork, 'description', language) : '';
  const whatsapp = settings?.socialLinks?.find(link => link.label?.toLowerCase().includes('whatsapp'))?.url || '';
  const contactUrl = artwork && !artwork.sold
    ? withWhatsAppMessage(artwork.whatsappUrl || whatsapp, language === 'ar' ? `أهلاً سند، عايز أعرف تفاصيل ${title}.` : `Hi Sanad, I'd like to ask about ${title}.`)
    : '';
  const sold = artwork?.sold === true;
  const onSale = !sold && Boolean(artwork?.onSale && Number(artwork.originalPrice) > Number(artwork.price));

  return (
    <div className="portfolio-site item-detail-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
      <SEO titleOverride={`${title} · SANADNDAHAB`} descriptionOverride={description || title} imageOverride={artwork?.imageUrl || undefined} typeOverride="article" />
      <Header />
      <main className="item-detail-main wrap">
        {loading ? (
          <p className="empty-state">{content.loading}…</p>
        ) : !artwork ? (
          <ItemNotFound title={content.pageNotFound} language={language} />
        ) : (
          <>
            <Link className="blog-back-link" to="/#art-shop">← {content.shopTitle}</Link>
            <article className="item-detail-layout">
              <div className="item-detail-image">
                {artwork.imageUrl
                  ? <ResponsiveImage src={artwork.imageUrl} alt={title} lazy={false} fetchPriority="high" sizes="(max-width: 800px) 100vw, 55vw" breakpoints={[400, 640, 900, 1200, 1600]} />
                  : <span aria-hidden="true">✳</span>}
              </div>
              <div className="item-detail-copy">
                <p className="eyebrow">{content.shopLabel}</p>
                <h1>{title}</h1>
                <p className="item-detail-description">{description}</p>
                {artwork.size && <p className="item-detail-fact"><strong>{content.pieceSize}</strong> {artwork.size}</p>}
                <p className="item-detail-price">
                  {onSale && <s>{formatPrice(artwork.originalPrice, artwork.currency || 'EGP', language)}</s>}
                  <strong>{formatPrice(artwork.price, artwork.currency || 'EGP', language)}</strong>
                </p>
                <p className="item-detail-status">{sold ? content.pieceSold : onSale ? content.pieceOnSale : content.pieceAvailable}</p>
                <div className="item-detail-actions">
                  {contactUrl && <a className="button button-yellow" href={contactUrl} target="_blank" rel="noopener noreferrer">{content.pieceDetails} <span aria-hidden="true">↗</span></a>}
                  <ShareLinkButton type="artwork" itemId={id} language={language} />
                </div>
              </div>
            </article>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export const MeetupDetailsPage = () => {
  const { id } = useParams();
  const { settings, loading } = useSiteSettings();
  const { language, content } = useLanguage();
  const meetups = Array.isArray(settings?.meetups) ? settings.meetups : [];
  const meetup = meetups.find((item, index) => (
    getShareId(item, index, 'meetup') === id
    && item.visible !== false
    && item.status !== 'draft'
  ));
  const title = meetup ? getLocalizedValue(meetup, 'title', language) : content.pageNotFound;
  const description = meetup ? getLocalizedValue(meetup, 'description', language) : '';
  const location = meetup ? getLocalizedValue(meetup, 'location', language) : '';
  const image = meetup?.imageUrl || settings?.heroImages?.[0] || settings?.heroImage || siteAssets.socialThumbnailPath;
  const whatsapp = settings?.socialLinks?.find(link => link.label?.toLowerCase().includes('whatsapp'))?.url || '';
  const bookingUrl = meetup?.bookingUrl || whatsapp;
  const details = meetup ? [
    [content.eventDate, formatEventDate(meetup.date, language)],
    [content.eventTime, meetup.time],
    [content.eventPlace, location],
    [content.eventPrice, meetup.price === '' || meetup.price == null ? '' : Number(meetup.price) === 0 ? content.eventFree : formatPrice(meetup.price, meetup.currency || 'EGP', language)],
    [content.eventSpots, meetup.spots],
  ].filter(([, value]) => value) : [];

  return (
    <div className="portfolio-site item-detail-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
      <SEO titleOverride={`${title} · SANADNDAHAB`} descriptionOverride={description || title} imageOverride={meetup?.imageUrl || undefined} typeOverride="article" />
      <Header />
      <main className="item-detail-main wrap">
        {loading ? (
          <p className="empty-state">{content.loading}…</p>
        ) : !meetup ? (
          <ItemNotFound title={content.pageNotFound} language={language} />
        ) : (
          <>
            <Link className="blog-back-link" to="/#meetups">← {content.meetupTitle}</Link>
            <article className="item-detail-layout">
              <div className="item-detail-image">
                <ResponsiveImage src={image} alt={title} lazy={false} fetchPriority="high" sizes="(max-width: 800px) 100vw, 55vw" breakpoints={[400, 640, 900, 1200, 1600]} />
              </div>
              <div className="item-detail-copy">
                <p className="eyebrow">{content.meetupLabel}</p>
                <h1>{title}</h1>
                <p className="item-detail-description">{description}</p>
                <dl className="item-detail-facts">
                  {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                <div className="item-detail-actions">
                  {bookingUrl && <a className="button button-yellow" href={bookingUrl} target="_blank" rel="noopener noreferrer">{content.eventBook} <span aria-hidden="true">↗</span></a>}
                  <ShareLinkButton type="meetup" itemId={id} language={language} />
                </div>
              </div>
            </article>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};
