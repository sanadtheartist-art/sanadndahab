import React, { useEffect } from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { formatPrice, getLocalizedValue, withWhatsAppMessage } from '../lib/contentUtils';
import ResponsiveImage from './ResponsiveImage';
import ShareLinkButton from './ShareLinkButton';
import { getShareCardId } from '../lib/shareLinks';
import { Link } from 'react-router-dom';

const ArtShopSection = () => {
  const { settings } = useSiteSettings();
  const { language, content } = useLanguage();
  const whatsapp = settings?.socialLinks?.find(link => link.label?.toLowerCase().includes('whatsapp'))?.url || '';
  const artworks = (settings?.artworks || [])
    .filter(artwork => artwork.visible !== false && artwork.status !== 'draft')
    .sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999));
  const sharedArtworkId = new URLSearchParams(window.location.search).get('artwork');

  useEffect(() => {
    if (!sharedArtworkId) return undefined;
    const timer = window.setTimeout(() => {
      document.getElementById(getShareCardId('artwork', sharedArtworkId))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [sharedArtworkId, settings?.artworks]);

  return (
    <section className="shop-section wrap" id="shop" aria-labelledby="shop-title">
      <div className="section-heading" data-reveal="true">
        <div>
          <p className="eyebrow">{content.shopLabel}</p>
          <h2 id="shop-title">{content.shopTitle}</h2>
        </div>
        <p className="section-intro">{content.shopIntro}</p>
      </div>

      {artworks.length ? (
        <div className="artwork-grid">
          {artworks.map((artwork, index) => {
            const title = getLocalizedValue(artwork, 'title', language);
            const shareId = String(artwork.id || artwork.title || artwork.titleAr || `artwork-${index}`);
            const detailsUrl = `/artwork/${encodeURIComponent(shareId)}`;
            const description = getLocalizedValue(artwork, 'description', language);
            const message = language === 'ar' ? `أهلاً سند، عايز أعرف تفاصيل ${title}.` : `Hi Sanad, I'd like to ask about ${title}.`;
            const contactUrl = withWhatsAppMessage(artwork.whatsappUrl || whatsapp, message);
            const sold = artwork.sold === true;
            const onSale = !sold && Boolean(artwork.onSale && Number(artwork.originalPrice) > Number(artwork.price));

            return (
              <article
                id={getShareCardId('artwork', shareId)}
                className={`artwork-card artwork-card-${index % 3}`}
                key={artwork.id || `${title}-${index}`}
                data-reveal={index % 2 === 0 ? 'pop' : 'tilt-right'}
                style={{ '--reveal-delay': `${Math.min((index % 3) * 70, 240)}ms` }}
              >
                <div className="artwork-image">
                  {artwork.imageUrl && (
                    <Link to={detailsUrl} aria-label={`${content.viewDetails}: ${title}`}>
                      <ResponsiveImage
                        src={artwork.imageUrl}
                        alt={title}
                        sizes="(max-width: 540px) 100vw, (max-width: 800px) 50vw, 33vw"
                        breakpoints={[320, 480, 640, 900, 1200]}
                        onError={event => { event.currentTarget.style.visibility = 'hidden'; }}
                      />
                    </Link>
                  )}
                  {!artwork.imageUrl && <span className="artwork-no-image" aria-hidden="true">✳</span>}
                  <span className={sold ? 'artwork-status sold' : onSale ? 'artwork-status sale' : 'artwork-status'}>
                    {sold ? content.pieceSold : onSale ? content.pieceOnSale : content.pieceAvailable}
                  </span>
                </div>
                <div className="artwork-details">
                  <div className="artwork-title-row">
                    <h3><Link to={detailsUrl}>{title}</Link></h3>
                    <span className="artwork-price-wrap">
                      {onSale && <s className="artwork-price-original">{formatPrice(artwork.originalPrice, artwork.currency || 'EGP', language)}</s>}
                      <span className={onSale ? 'artwork-price is-sale' : 'artwork-price'}>{formatPrice(artwork.price, artwork.currency || 'EGP', language)}</span>
                    </span>
                  </div>
                  <p>{description}</p>
                  {artwork.medium && <p className="artwork-size">Medium: {artwork.medium}</p>}
                  {artwork.size && <p className="artwork-size">{content.pieceSize}: {artwork.size}</p>}
                  <div className="artwork-actions">
                    <Link className="text-link" to={detailsUrl}>
                      {content.viewDetails} <span aria-hidden="true">↗</span>
                    </Link>
                    {contactUrl && !sold && (
                      <a className="text-link" href={contactUrl} target="_blank" rel="noopener noreferrer">
                        {content.pieceDetails} <span aria-hidden="true">↗</span>
                      </a>
                    )}
                    <ShareLinkButton type="artwork" itemId={shareId} sectionId="art-shop" language={language} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="empty-state">{content.shopEmpty}</p>
      )}

      <span className="section-index" aria-hidden="true">02 / ORIGINALS</span>
      <span className="section-spark" aria-hidden="true">✳</span>
    </section>
  );
};

export default ArtShopSection;
