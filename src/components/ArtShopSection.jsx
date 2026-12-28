import React from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { formatPrice, getLocalizedValue, withWhatsAppMessage } from '../lib/contentUtils';

const ArtShopSection = () => {
  const { settings } = useSiteSettings();
  const { language, content } = useLanguage();
  const whatsapp = settings?.socialLinks?.find(link => link.label?.toLowerCase().includes('whatsapp'))?.url || '';
  const artworks = (settings?.artworks || [])
    .filter(artwork => artwork.visible !== false && artwork.status !== 'draft')
    .sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999));

  return (
    <section className="shop-section wrap" id="art-shop" aria-labelledby="shop-title">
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
            const description = getLocalizedValue(artwork, 'description', language);
            const message = language === 'ar' ? `أهلاً سند، عايز أعرف تفاصيل ${title}.` : `Hi Sanad, I'd like to ask about ${title}.`;
            const contactUrl = withWhatsAppMessage(artwork.whatsappUrl || whatsapp, message);
            const sold = artwork.sold === true;

            return (
              <article
                className={`artwork-card artwork-card-${index % 3}`}
                key={artwork.id || `${title}-${index}`}
                data-reveal={index % 2 === 0 ? 'pop' : 'tilt-right'}
                style={{ '--reveal-delay': `${Math.min((index % 3) * 70, 240)}ms` }}
              >
                <div className="artwork-image">
                  {artwork.imageUrl && (
                    <img src={artwork.imageUrl} alt={title} loading="lazy" onError={event => { event.currentTarget.style.visibility = 'hidden'; }} />
                  )}
                  {!artwork.imageUrl && <span className="artwork-no-image" aria-hidden="true">✳</span>}
                  <span className={sold ? 'artwork-status sold' : 'artwork-status'}>{sold ? content.pieceSold : content.pieceAvailable}</span>
                </div>
                <div className="artwork-details">
                  <div className="artwork-title-row">
                    <h3>{title}</h3>
                    <span className="artwork-price">{formatPrice(artwork.price, artwork.currency || 'EGP', language)}</span>
                  </div>
                  <p>{description}</p>
                  {artwork.size && <p className="artwork-size">{content.pieceSize}: {artwork.size}</p>}
                  {contactUrl && !sold && (
                    <a className="text-link" href={contactUrl} target="_blank" rel="noopener noreferrer">
                      {content.pieceDetails} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="empty-state">{content.shopEmpty}</p>
      )}

      {settings?.supportArtistUrl && (
        <aside className="support-card" data-reveal="pop">
          <div>
            <h3>{content.supportTitle}</h3>
            <p>{content.supportText}</p>
          </div>
          <a className="button button-purple" href={settings.supportArtistUrl} target="_blank" rel="noopener noreferrer">
            {(language === 'ar' ? settings.supportArtistLabelAr : settings.supportArtistLabel) || content.supportButton} <span aria-hidden="true">↗</span>
          </a>
        </aside>
      )}
      <span className="section-index" aria-hidden="true">02 / ORIGINALS</span>
      <span className="section-spark" aria-hidden="true">✳</span>
    </section>
  );
};

export default ArtShopSection;
