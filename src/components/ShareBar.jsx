import React, { useState } from 'react';
import { copyText } from '../lib/shareLinks';

/**
 * Plain, zero-third-party-script share links: WhatsApp, Facebook, and Copy Link.
 */
const ShareBar = ({ url, title = 'Sanad | Mural Artist & Street Art in Dahab, Egypt', language = 'en', className = '' }) => {
  const [copied, setCopied] = useState(false);
  const isArabic = language === 'ar';
  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : 'https://sanadndahab.com/');
  const waHref = `https://wa.me/?text=${encodeURIComponent(`${title} — ${shareUrl}`)}`;
  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;

  const handleCopy = async () => {
    try {
      await copyText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  return (
    <div className={`share-bar ${className}`.trim()} role="group" aria-label={isArabic ? 'مشاركة الصفحة' : 'Share this page'}>
      <span className="share-bar-label">{isArabic ? 'مشاركة:' : 'Share:'}</span>
      <a className="share-pill" href={waHref} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
      <a className="share-pill" href={fbHref} target="_blank" rel="noopener noreferrer">
        Facebook
      </a>
      <button type="button" className="share-pill" onClick={handleCopy}>
        <span aria-live="polite">
          {copied ? (isArabic ? 'تم النسخ' : 'Copied') : (isArabic ? 'نسخ الرابط' : 'Copy link')}
        </span>
      </button>
    </div>
  );
};

export default ShareBar;
