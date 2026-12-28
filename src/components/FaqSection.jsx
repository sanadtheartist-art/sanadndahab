import React from 'react';
import { useLanguage } from '../lib/LanguageContext';

const FaqSection = ({ settings }) => {
  const { language, content } = useLanguage();
  const items = (Array.isArray(settings?.faqs) ? settings.faqs : [])
    .filter(item => item?.visible !== false)
    .filter(item => (item.question || item.questionAr) && (item.answer || item.answerAr));

  if (settings?.faqEnabled === false || !items.length) return null;

  const isArabic = language === 'ar';
  const text = (item, key) => {
    const localized = isArabic ? item[`${key}Ar`] : item[key];
    return localized || item[key] || item[`${key}Ar`];
  };

  return (
    <section className="faq-section wrap" id="faq" aria-labelledby="faq-title">
      <div className="section-heading" data-reveal="true">
        <div>
          <p className="eyebrow">{content.faqLabel}</p>
          <h2 id="faq-title">{content.faqTitle}</h2>
        </div>
        <p className="section-intro">{content.faqIntro}</p>
      </div>
      <div className="faq-list">
        {items.map((item, index) => (
          <details className="faq-item" key={item.id || `${item.question}-${index}`} data-reveal={index % 2 ? 'tilt-right' : 'true'}>
            <summary>
              <span>{text(item, 'question')}</span>
              <span className="faq-toggle" aria-hidden="true">+</span>
            </summary>
            <div className="faq-answer">{text(item, 'answer')}</div>
          </details>
        ))}
      </div>
    </section>
  );
};

export default FaqSection;
