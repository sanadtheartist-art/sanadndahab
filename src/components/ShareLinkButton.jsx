import { useState } from 'react';
import { copyText, getShareUrl } from '../lib/shareLinks';

const ShareLinkButton = ({ type, itemId, sectionId, language = 'en' }) => {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const isArabic = language === 'ar';

  const handleCopy = async () => {
    try {
      await copyText(getShareUrl(type, itemId, sectionId));
      setCopied(true);
      setFailed(false);
      window.setTimeout(() => setCopied(false), 2200);
    } catch (error) {
      console.error('Could not copy share link:', error);
      setFailed(true);
      window.setTimeout(() => setFailed(false), 2600);
    }
  };

  return (
    <button type="button" className="share-link-button" onClick={handleCopy}>
      <span aria-hidden="true">↗</span>
      <span aria-live="polite">
        {copied ? (isArabic ? 'تم نسخ الرابط' : 'Link copied') : failed ? (isArabic ? 'تعذر النسخ' : 'Could not copy') : (isArabic ? 'مشاركة' : 'Share')}
      </span>
    </button>
  );
};

export default ShareLinkButton;
