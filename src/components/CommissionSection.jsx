import React from 'react';
import { COMMISSION_STEPS_DRAFT, buildWhatsAppUrl } from '../config/siteFacts';
import { useLanguage } from '../lib/LanguageContext';
import { arabicDraftStrings } from '../config/arabicDraftStrings';

const CommissionSection = () => {
  const { language } = useLanguage();
  const isArabic = language === 'ar';
  const steps = isArabic ? arabicDraftStrings.commission.steps : COMMISSION_STEPS_DRAFT;

  return (
    <section className="commission-section wrap" id="commission" aria-labelledby="commission-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{isArabic ? arabicDraftStrings.commission.eyebrow : 'How a commission works'}</p>
          <h2 id="commission-title">
            {isArabic ? arabicDraftStrings.commission.title : 'Three steps from wall photo to finished mural'}
          </h2>
        </div>
        <p className="section-intro">
          {isArabic
            ? arabicDraftStrings.commission.note
            : 'Simple process for camps, hotels, restaurants and private spaces across Dahab, Nuweiba, Sharm El Sheikh and Cairo.'}
        </p>
      </div>

      <div className="commission-grid">
        {steps.map(item => (
          <article className="commission-card" key={item.step}>
            <span className="commission-step" aria-hidden="true">{item.step}</span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </article>
        ))}
      </div>

      <div className="commission-cta">
        <a
          className="button button-yellow"
          href={buildWhatsAppUrl(
            isArabic
              ? 'أهلاً سند، عندي صورة حائط وعايز أسأل عن جدارية.'
              : 'Hi Sanad, I have a wall photo and size to share for a mural quote.'
          )}
          target="_blank"
          rel="noopener noreferrer"
        >
          {isArabic ? 'أرسل صورة الحائط على واتساب' : 'Send your wall photo on WhatsApp'}
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
};

export default CommissionSection;
