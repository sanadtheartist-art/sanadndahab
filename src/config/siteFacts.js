export const SITE_URL = 'https://sanadndahab.com';

export const BRAND_LOGO = 'Sanad · Murals, Dahab';

export const SEO_DEFAULTS = {
  title: 'Sanad | Mural Artist & Street Art in Dahab, Egypt',
  description:
    'Mural artist in Dahab painting camps, cafés, hotels and homes across South Sinai. See the work and message Sanad on WhatsApp for a quote.',
  h1: 'Sanad: mural artist and street art in Dahab, Egypt',
  ogImage: `${SITE_URL}/assets/site-thumbnail.jpeg`,
};

export const ARTIST_FACTS = {
  name: 'Sanad',
  alternateName: 'Mahmoud Sanad',
  location: 'Dahab, South Sinai, Egypt',
  locality: 'Dahab',
  region: 'South Sinai',
  country: 'EG',
  whatsappNumber: '+201060870151',
  whatsappDigits: '201060870151',
  email: 'sanadndahab@gmail.com',
  dailyDahabListing: 'https://dailydahab.com/listing/mural-artist/',
  areas: ['Dahab', 'Nuweiba', 'Sharm El Sheikh', 'Cairo'],
  venueTypes: ['camps', 'hotels', 'restaurants', 'private spaces'],
  knownSocials: [
    'https://www.facebook.com/sanadndahab',
    'https://www.tiktok.com/@sanadndahab',
    'https://dailydahab.com/listing/mural-artist/',
  ],
};

export const SERVICE_FILTERS = [
  { id: 'all', label: 'All work' },
  { id: 'underwater', label: 'Underwater & marine life' },
  { id: 'bedouin', label: 'Bedouin & bohemian decor' },
  { id: 'graffiti', label: 'Graffiti & calligraphy' },
  { id: 'facade', label: 'Large facade painting' },
];

export const COMMISSION_STEPS_DRAFT = [
  {
    step: '01',
    title: 'Send a wall photo & size',
    text: 'Message Sanad on WhatsApp with a quick photo of the wall, approximate dimensions, your town (Dahab, Nuweiba, Sharm El Sheikh or Cairo) and the mood you have in mind.',
  },
  {
    step: '02',
    title: 'Get a sketch & clear price',
    text: 'Together you agree on the concept, color direction, paint materials, estimated painting days and a transparent quote before any work begins.',
  },
  {
    step: '03',
    title: 'Painting days & finish',
    text: 'Sanad prepares the surface, paints the mural on site with durable interior or outdoor paints, and finishes with a final walkthrough so it fits the space.',
  },
];

export const buildWhatsAppUrl = (message = 'Hi Sanad, I would like to ask about a mural.') =>
  `https://wa.me/${ARTIST_FACTS.whatsappDigits}?text=${encodeURIComponent(message)}`;

export const slugifyProject = (title, fallbackId = '') => {
  const base = String(title || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (base) return base;
  return String(fallbackId || 'mural')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'mural';
};

export const getProjectSlug = (project) => {
  if (!project) return '';
  if (typeof project.slug === 'string' && project.slug.trim()) {
    return slugifyProject(project.slug, project.id);
  }
  return slugifyProject(project.title, project.id);
};

export const matchServiceCategory = (project) => {
  const explicit = String(project?.serviceCategory || '').trim().toLowerCase();
  if (['underwater', 'bedouin', 'graffiti', 'facade'].includes(explicit)) {
    return explicit;
  }
  const haystack = `${project?.category || ''} ${project?.title || ''} ${project?.description || ''}`.toLowerCase();
  if (/dolphin|reef|marine|underwater|coral|sea|ocean|fish|turtle/.test(haystack)) return 'underwater';
  if (/bedouin|boho|bohemian|cactus|desert|sinai|camp|tent/.test(haystack)) return 'bedouin';
  if (/graffiti|calligraphy|letter|type|wall of fame|portrait|walter/.test(haystack)) return 'graffiti';
  if (/facade|building|exterior|hotel|front|large/.test(haystack)) return 'facade';
  return '';
};

export const isSafeSocialUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  // Exclude broken Instagram login redirect placeholder
  if (/instagram\.com\/accounts\/onetap/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};
