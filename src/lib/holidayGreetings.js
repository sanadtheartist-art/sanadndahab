const fixedHolidayMessages = {
  '01-01': 'greetingNewYear',
  '01-07': 'greetingCopticChristmas',
  '02-14': 'greetingValentines',
  '03-21': 'greetingMothersDay',
  '04-25': 'greetingSinaiLiberation',
  '05-01': 'greetingLabourDay',
  '06-30': 'greetingJune30',
  '07-23': 'greetingRevolutionDay',
  '10-06': 'greetingArmedForcesDay',
  '12-25': 'greetingChristmas',
};

const datePart = (parts, type) => Number(parts.find(part => part.type === type)?.value);

export const getHolidayGreetingKey = (date = new Date()) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;

  const cairoParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const month = String(datePart(cairoParts, 'month')).padStart(2, '0');
  const day = String(datePart(cairoParts, 'day')).padStart(2, '0');
  const fixedHoliday = fixedHolidayMessages[`${month}-${day}`];
  if (fixedHoliday) return fixedHoliday;

  const hijriFormatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
    timeZone: 'Africa/Cairo',
    month: 'numeric',
    day: 'numeric',
  });
  if (!hijriFormatter.resolvedOptions().calendar.startsWith('islamic')) return null;

  const hijriParts = hijriFormatter.formatToParts(date);
  const hijriMonth = datePart(hijriParts, 'month');
  const hijriDay = datePart(hijriParts, 'day');

  if (hijriMonth === 9) return 'greetingRamadan';
  if (hijriMonth === 10 && hijriDay <= 3) return 'greetingEidFitr';
  if (hijriMonth === 12 && hijriDay >= 10 && hijriDay <= 13) return 'greetingEidAdha';
  if (hijriMonth === 1 && hijriDay === 1) return 'greetingIslamicNewYear';
  if (hijriMonth === 3 && hijriDay === 12) return 'greetingMawlid';

  return null;
};
