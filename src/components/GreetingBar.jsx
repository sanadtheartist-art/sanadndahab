import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { getHolidayGreetingKey } from '../lib/holidayGreetings';

const GreetingBar = () => {
  const { settings } = useSiteSettings();
  const { content, language } = useLanguage();

  if (settings?.greetingBarEnabled === false) return null;

  const customMessage = (language === 'ar' ? settings?.greetingBarTextAr : settings?.greetingBarText)?.trim();
  const greetingKey = getHolidayGreetingKey();
  const message = customMessage || (greetingKey ? content[greetingKey] : '');
  if (!message) return null;

  return (
    <aside className="greeting-bar" role="status" aria-live="polite">
      <span aria-hidden="true">✦</span>
      <p>{message}</p>
      <span aria-hidden="true">✦</span>
    </aside>
  );
};

export default GreetingBar;
