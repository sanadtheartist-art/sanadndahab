import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { StarTwinkle } from './CartoonAccents';

const ContactSection = ({ sectionId = 'contact' }) => {
  const { settings } = useSiteSettings();
  const { content } = useLanguage();
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState('idle');
  const socials = (settings?.socialLinks || []).filter(link => link.url);
  const whatsapp = socials.find(link => link.label?.toLowerCase().includes('whatsapp'));
  const email = settings?.emailLink;

  const handleChange = event => {
    setFormData(previous => ({ ...previous, [event.target.name]: event.target.value }));
    if (status === 'error') setStatus('idle');
  };

  const handleSubmit = async event => {
    event.preventDefault();
    setStatus('submitting');
    try {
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
      setStatus('error');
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
          {whatsapp && (
            <a className="button button-yellow" href={whatsapp.url} target="_blank" rel="noopener noreferrer">
              {content.whatsapp} <span aria-hidden="true">↗</span>
            </a>
          )}
          {email && (
            <a className="contact-email" href={`mailto:${email}`}>{email}</a>
          )}
          {socials.length > 0 && (
            <div className="social-links" aria-label={content.contactLabel}>
              {socials.map((link, index) => (
                <a key={`${link.label}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          )}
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
          {status === 'success' && <p className="form-status" role="status">{content.messageSent}</p>}
        </form>
      </div>
      {whatsapp && (
        <a className="contact-floating" href={whatsapp.url} target="_blank" rel="noopener noreferrer" aria-label={content.whatsapp}>
          <span className="contact-floating-mark" aria-hidden="true">↗</span>
          <span>{content.whatsapp}</span>
        </a>
      )}
    </section>
  );
};

export default ContactSection;
