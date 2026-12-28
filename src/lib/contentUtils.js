export const getLocalizedValue = (item, field, language) => {
  const localized = language === 'ar' ? item?.[`${field}Ar`] : '';
  return typeof localized === 'string' && localized.trim() ? localized : item?.[field] || '';
};

export const formatPrice = (value, currency = 'EGP', language = 'en') => {
  if (value === '' || value == null || !Number.isFinite(Number(value))) return '';

  try {
    return new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-EG', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(Number(value));
  } catch {
    return `${value} ${currency}`;
  }
};

export const formatEventDate = (date, language = 'en') => {
  if (!date) return '';
  const value = new Date(`${date}T00:00:00`);
  if (Number.isNaN(value.getTime())) return date;

  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-EG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(value);
};

export const withWhatsAppMessage = (url, message) => {
  if (!url) return '';
  try {
    const link = new URL(url);
    link.searchParams.set('text', message);
    return link.toString();
  } catch {
    return url;
  }
};
