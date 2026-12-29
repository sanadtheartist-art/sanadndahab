import React, { useState } from 'react';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { StarTwinkle } from './CartoonAccents';
import ShareBar from './ShareBar';
import { ARTIST_FACTS, SITE_URL, buildWhatsAppUrl, isSafeSocialUrl } from '../config/siteFacts';

const ContactSection = ({ sectionId = 'contact' }) => {
  const { settings } = useSiteSettings();
  const { content, language } = useLanguage();
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState('idle');
  const socials = (settings?.socialLinks || []).filter(link => isSafeSocialUrl(link.url));
  const whatsappUrl = socials.find(link => link.label?.toLowerCase().includes('whatsapp'))?.url || buildWhatsAppUrl();
  const email = settings?.emailLink || ARTIST_FACTS.email;
  const mailtoUrl = email
    ? `mailto:${email}?subject=${encodeURIComponent(`Website message from ${formData.name}`)}&body=${encodeURIComponent(`Name: ${formData.name}\nEmail: ${formData.email}\n\n${formData.message}`)}`
    : '';

  const handleChange = event => {
    setFormData(previous => ({ ...previous, [event.target.name]: event.target.value }));
    if (status === 'error' || status === 'email-fallback') setStatus('idle');
  };

  const handleSubmit = async event => {
    event.preventDefault();
    setStatus('submitting');
    try {
      const [{ collection, addDoc, serverTimestamp }, { db }] = await Promise.all([
        import('firebase/firestore'),
        import('../lib/firebase'),
      ]);
      await addDoc(collection(db, 'messages'), {
        ...formData,
        createdAt: serverTimestamp(),
        read: false,
      });
      setFormData({ name: '', email: '', message: '' });
      setStatus('success');
      window.setTimeout(() => setStatus(current => current === 'success' ? 'idle' : current), 5000);
    } catch (error) {
      console.error('Failed to send contact message:', error);
      setStatus(email ? 'email-fallback' : 'error');
    }
  };

  return (
    <section className="contact-section" id={sectionId} aria-labelledby="contact-title">
      <div className="contact-inner wrap">
        <div className="contact-copy" data-reveal="true">
          <p className="eyebrow">{content.contactLabel}</p>
          <h2 id="contact-title">
            {content.contactTitle}
            <StarTwinkle className="contact-star-doodle" color="var(--yellow)" size={32} />
          </h2>
          <p>{content.contactText}</p>
          <a className="button button-yellow" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            {content.whatsapp} <span aria-hidden="true">↗</span>
          </a>
          <a className="contact-email" href={`mailto:${email}`}>{email}</a>
          <a className="contact-email" href={ARTIST_FACTS.dailyDahabListing} target="_blank" rel="noopener noreferrer">
            Daily Dahab Listing ↗
          </a>
          {socials.length > 0 && (
            <div className="social-links" aria-label={content.contactLabel}>
              {socials.map((link, index) => (
                <a key={`${link.label}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          )}
          <ShareBar url={`${SITE_URL}/`} language={language} />
        </div>
        <form className="contact-form" onSubmit={handleSubmit} data-reveal="tilt-right" style={{ '--reveal-delay': '100ms' }}>
          <h3>{content.messageLabel}</h3>
          <label>
            <span>{content.name}</span>
            <input name="name" value={formData.name} onChange={handleChange} autoComplete="name" required disabled={status === 'submitting'} />
          </label>
          <label>
            <span>{content.email}</span>
            <input type="email" name="email" value={formData.email} onChange={handleChange} autoComplete="email" required disabled={status === 'submitting'} />
          </label>
          <label>
            <span>{content.message}</span>
            <textarea name="message" rows="4" value={formData.message} onChange={handleChange} required disabled={status === 'submitting'} />
          </label>
          <button type="submit" className="button button-ink" disabled={status === 'submitting'}>
            {status === 'submitting' ? content.sending : status === 'success' ? content.messageSent : content.sendMessage}
            {status !== 'success' && <span aria-hidden="true">↗</span>}
          </button>
          {status === 'error' && <p className="form-status error" role="alert">{content.messageError}</p>}
          {status === 'email-fallback' && (
            <p className="form-status error" role="alert">
              {content.messageFallback}{' '}
              <a href={mailtoUrl}>{content.sendByEmail}</a>
            </p>
          )}
          {status === 'success' && <p className="form-status" role="status">{content.messageSent}</p>}
        </form>
      </div>
      <a className="contact-floating" href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label={content.whatsapp}>
        <span className="contact-floating-mark" aria-hidden="true">↗</span>
        <span>{language === 'ar' ? 'واتساب' : 'WhatsApp Sanad'}</span>
      </a>
    </section>
  );
};

export default ContactSection;
