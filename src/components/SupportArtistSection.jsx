import React, { useState } from 'react';
import { useLanguage } from '../lib/LanguageContext';

const SupportArtistSection = ({ settings, sectionId = 'support-artist' }) => {
  const { language, content } = useLanguage();
  const [copiedMethod, setCopiedMethod] = useState('');
  const supportMethods = (Array.isArray(settings?.supportMethods) ? settings.supportMethods : [])
    .filter(method => method?.enabled !== false && method?.label && method?.destination);
  const supportOptions = [
    ...supportMethods,
    ...(settings?.supportArtistUrl && !supportMethods.some(method => method.destination === settings.supportArtistUrl)
      ? [{ id: 'legacy-support-link', kind: 'other', label: settings.supportArtistLabel || content.supportButton, destination: settings.supportArtistUrl }]
      : []),
  ];

  if (!supportOptions.length) return null;

  const copySupportDestination = async (method, id) => {
    try {
      await navigator.clipboard.writeText(method.destination);
      setCopiedMethod(id);
      window.setTimeout(() => setCopiedMethod(current => current === id ? '' : current), 2200);
    } catch (error) {
      console.error('Could not copy support destination:', error);
      setCopiedMethod(`failed-${id}`);
    }
  };

  return (
    <section className="support-section wrap" id={sectionId} aria-label={content.supportTitle}>
      <aside className="support-card" data-reveal="pop">
        <div className="support-card-copy">
          <h2>{content.supportTitle}</h2>
          <p>{content.supportText}</p>
        </div>
        <div className="support-methods">
          {supportOptions.map((method, index) => {
            const id = method.id || `${method.kind}-${index}`;
            const isLink = /^https?:\/\//i.test(method.destination);
            return (
              <div className={`support-method support-method-${method.kind || 'other'}`} key={id}>
                <div className="support-method-info">
                  <strong>{method.label}</strong>
                  {method.network && <span>{method.network}</span>}
                  {method.note && <p>{method.note}</p>}
                  {!isLink && <code dir="ltr">{method.destination}</code>}
                </div>
                {isLink ? (
                  <a className="button button-ink" href={method.destination} target="_blank" rel="noopener noreferrer">
                    {content.supportButton} <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  <button type="button" className="button button-ink" onClick={() => copySupportDestination(method, id)}>
                    {copiedMethod === id ? (language === 'ar' ? 'تم النسخ' : 'Copied') : copiedMethod === `failed-${id}` ? (language === 'ar' ? 'انسخ العنوان' : 'Select to copy') : (language === 'ar' ? 'انسخ' : 'Copy')}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </section>
  );
};

export default SupportArtistSection;
