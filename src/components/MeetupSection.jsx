import React, { useEffect } from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { formatEventDate, formatPrice, getLocalizedValue } from '../lib/contentUtils';
import { siteAssets } from '../config/siteAssets';
import ResponsiveImage from './ResponsiveImage';
import ShareLinkButton from './ShareLinkButton';
import { getShareCardId } from '../lib/shareLinks';
import { Link } from 'react-router-dom';

const MeetupSection = () => {
  const { settings } = useSiteSettings();
  const { language, content } = useLanguage();
  const events = (settings?.meetups || [])
    .filter(event => {
      if (event.visible === false || event.status === 'draft') return false;
      if (!event.date) return true;
      const endOfEventDay = new Date(`${event.date}T23:59:59`);
      return !Number.isNaN(endOfEventDay.getTime()) && endOfEventDay >= new Date();
    })
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const sharedMeetupId = new URLSearchParams(window.location.search).get('meetup');
  const whatsapp = settings?.socialLinks?.find(link => link.label?.toLowerCase().includes('whatsapp'))?.url || '';
  const fallbackImage = settings?.heroImages?.[0]
    || settings?.heroImage
    || settings?.aboutImages?.[0]
    || settings?.aboutImage
    || siteAssets.socialThumbnailPath;

  useEffect(() => {
    if (!sharedMeetupId) return undefined;
    const timer = window.setTimeout(() => {
      document.getElementById(getShareCardId('meetup', sharedMeetupId))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [sharedMeetupId, settings?.meetups]);

  return (
    <section className="meetups-section wrap" id="meetups" aria-labelledby="meetups-title">
      <div className="section-heading" data-reveal="true">
        <div>
          <p className="eyebrow">{content.meetupLabel}</p>
          <h2 id="meetups-title">{content.meetupTitle}</h2>
        </div>
        <p className="section-intro">{content.meetupIntro}</p>
      </div>

      {events.length ? (
        <div className="meetup-grid">
          {events.map((event, index) => {
            const title = getLocalizedValue(event, 'title', language);
            const shareId = String(event.id || event.title || event.titleAr || `meetup-${index}`);
            const detailsUrl = `/meetup/${encodeURIComponent(shareId)}`;
            const description = getLocalizedValue(event, 'description', language);
            const location = getLocalizedValue(event, 'location', language);
            const price = Number(event.price) === 0 ? content.eventFree : formatPrice(event.price, event.currency || 'EGP', language);
            const bookingUrl = event.bookingUrl || whatsapp || '#contact';
            const imageUrl = event.imageUrl || fallbackImage;

            return (
              <article
                id={getShareCardId('meetup', shareId)}
                className={`meetup-card meetup-card-${index % 2}`}
                key={event.id || `${title}-${index}`}
                data-reveal="pop"
                style={{ '--reveal-delay': `${Math.min(index * 80, 240)}ms` }}
              >
                <span className="meetup-ticket-notch meetup-ticket-notch-top" aria-hidden="true" />
                <span className="meetup-ticket-notch meetup-ticket-notch-bottom" aria-hidden="true" />
                <div className="meetup-card-image">
                  <Link to={detailsUrl} aria-label={`${content.eventDetails}: ${title}`}>
                    <ResponsiveImage
                      src={imageUrl}
                      alt={title}
                      sizes="(max-width: 800px) 100vw, 45vw"
                      breakpoints={[320, 480, 640, 900, 1200]}
                      onError={event => {
                        const image = event.currentTarget;
                        if (image.dataset.fallbackApplied) {
                          image.style.display = 'none';
                          return;
                        }
                        image.dataset.fallbackApplied = 'true';
                        image.src = fallbackImage;
                      }}
                    />
                  </Link>
                  <span className="meetup-date-tag">
                    {event.date ? formatEventDate(event.date, language) : content.nextMeetup}
                  </span>
                </div>
                <div className="meetup-card-content">
                  <div className="meetup-card-heading">
                    <span className="meetup-mark" aria-hidden="true">✳</span>
                    <span className="meetup-kicker">{content.nextMeetup}</span>
                  </div>
                  <h3><Link to={detailsUrl}>{title}</Link></h3>
                  <p className="meetup-description">{description}</p>
                  <dl className="meetup-details">
                    {event.time && <div><dt>{content.eventTime}</dt><dd>{event.time}</dd></div>}
                    {location && <div><dt>{content.eventPlace}</dt><dd>{location}</dd></div>}
                    {event.price !== '' && event.price != null && <div><dt>{content.eventPrice}</dt><dd>{price}</dd></div>}
                    {event.spots && <div><dt>{content.eventSpots}</dt><dd>{event.spots}</dd></div>}
                  </dl>
                  <div className="meetup-card-actions">
                    <Link className="text-link" to={detailsUrl}>
                      {content.eventDetails} <span aria-hidden="true">↗</span>
                    </Link>
                    <a className="button button-yellow" href={bookingUrl} target={bookingUrl.startsWith('http') ? '_blank' : undefined} rel={bookingUrl.startsWith('http') ? 'noopener noreferrer' : undefined}>
                      {content.eventBook} <span aria-hidden="true">↗</span>
                    </a>
                    <ShareLinkButton type="meetup" itemId={shareId} sectionId="meetups" language={language} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="empty-state">{content.meetupEmpty}</p>
      )}
      <span className="section-index" aria-hidden="true">03 / IN PERSON</span>
      <span className="section-spark" aria-hidden="true">✳</span>
    </section>
  );
};

export default MeetupSection;
