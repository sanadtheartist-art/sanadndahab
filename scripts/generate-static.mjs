import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ARTIST_FACTS,
  BRAND_LOGO,
  COMMISSION_STEPS_DRAFT,
  SEO_DEFAULTS,
  SITE_URL,
  buildWhatsAppUrl,
  getProjectSlug,
  isSafeSocialUrl,
} from '../src/config/siteFacts.js';
import { ARABIC_PUBLISHED, arabicDraftStrings } from '../src/config/arabicDraftStrings.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'my-art-portfolio-43d92';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripTags(value) {
  return String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function decodeFirestoreValue(val) {
  if (!val || typeof val !== 'object') return null;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(decodeFirestoreValue);
  if ('mapValue' in val) {
    const obj = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      obj[k] = decodeFirestoreValue(v);
    }
    return obj;
  }
  return null;
}

function decodeDocument(doc) {
  const out = {};
  if (doc.name) out.id = doc.name.split('/').pop();
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function loadData() {
  let projects = [];
  let settings = {};
  let source = 'firestore-rest';

  try {
    const queryRes = await fetchJsonWithTimeout(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/(default)/documents:runQuery`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'projects' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'status' },
                op: 'EQUAL',
                value: { stringValue: 'published' },
              },
            },
          },
        }),
      }
    );
    projects = (Array.isArray(queryRes) ? queryRes : [])
      .filter(entry => entry?.document)
      .map(entry => decodeDocument(entry.document));
  } catch (err) {
    source = 'local-fallback';
    console.warn(`[generate-static] Firestore projects fetch unavailable (${err.message}); falling back to projects_dump.json`);
    const dumpPath = path.join(ROOT, 'projects_dump.json');
    if (fs.existsSync(dumpPath)) {
      const dump = JSON.parse(fs.readFileSync(dumpPath, 'utf8'));
      projects = (Array.isArray(dump) ? dump : []).filter(p => p.status !== 'draft');
    }
  }

  try {
    const settingsDoc = await fetchJsonWithTimeout(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/(default)/documents/settings/global`
    );
    settings = decodeDocument(settingsDoc);
  } catch (err) {
    console.warn(`[generate-static] Firestore settings fetch unavailable (${err.message}); using defaults.`);
    settings = {};
  }

  projects.sort((a, b) => {
    if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
    const orderA = a.sortOrder ?? 99999;
    const orderB = b.sortOrder ?? 99999;
    if (orderA !== orderB) return orderA - orderB;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });

  // Ensure unique slugs across all published projects
  const seen = new Set();
  projects = projects.map(project => {
    let slug = getProjectSlug(project);
    let candidate = slug;
    let n = 2;
    while (seen.has(candidate)) {
      candidate = `${slug}-${n++}`;
    }
    seen.add(candidate);
    return { ...project, _slug: candidate };
  });

  console.log(`[generate-static] Source=${source} | Published projects=${projects.length} | Artworks=${(settings.artworks || []).length} | Meetups=${(settings.meetups || []).length}`);
  return { projects, settings, source };
}

function optimizeImg(url, width = 900) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.includes('cloudinary.com')) {
    return trimmed
      .replace(/\/upload\/(?:f_[^/]+,q_[^/]+,w_\d+,c_limit\/)?/, '/upload/')
      .replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
  }
  if (/googleusercontent\.com|ggpht\.com/i.test(trimmed)) {
    const clean = trimmed.replace(/=s\d+[^&]*/gi, '').replace(/=w\d+[^&]*/gi, '');
    return `${clean}=s${width}`;
  }
  return trimmed;
}

function buildSrcSet(url, widths = [400, 640, 900, 1200]) {
  if (!url) return '';
  if (url.includes('cloudinary.com') || /googleusercontent\.com|ggpht\.com/i.test(url)) {
    return widths.map(w => `${escapeHtml(optimizeImg(url, w))} ${w}w`).join(', ');
  }
  return '';
}

function getUpcomingMeetups(settings) {
  const now = new Date();
  return (Array.isArray(settings.meetups) ? settings.meetups : [])
    .filter(m => {
      if (!m || m.visible === false || m.status === 'draft') return false;
      if (!m.date) return false;
      const end = new Date(`${m.date}T23:59:59`);
      return !Number.isNaN(end.getTime()) && end >= now;
    })
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

function getVisibleArtworks(settings) {
  return (Array.isArray(settings.artworks) ? settings.artworks : [])
    .filter(a => a && a.visible !== false && a.status !== 'draft')
    .sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999));
}

function getSafeSocialUrls(settings) {
  const fromSettings = (Array.isArray(settings.socialLinks) ? settings.socialLinks : [])
    .map(l => l?.url)
    .filter(isSafeSocialUrl);
  return [...new Set([...fromSettings, ...ARTIST_FACTS.knownSocials])];
}

function buildHeadAssets(templateHtml) {
  const scriptMatches = templateHtml.match(/<script\b[^>]*type="module"[^>]*src="[^"]+"[^>]*><\/script>/gi) || [];
  const cssMatches = templateHtml.match(/<link\b[^>]*rel="(?:stylesheet|modulepreload)"[^>]*>/gi) || [];
  return [...cssMatches, ...scriptMatches].join('\n  ');
}

function renderShareLinks(url, title) {
  const wa = `https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`;
  const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  return `
    <div class="share-bar" role="group" aria-label="Share this page">
      <span class="share-bar-label">Share:</span>
      <a class="share-pill" href="${escapeHtml(wa)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a class="share-pill" href="${escapeHtml(fb)}" target="_blank" rel="noopener noreferrer">Facebook</a>
      <a class="share-pill" href="${escapeHtml(url)}">Page link</a>
    </div>`;
}

function renderHeader(isArabic = false) {
  if (isArabic) {
    return `
      <header class="site-header">
        <nav class="site-nav wrap" aria-label="التنقل الرئيسي">
          <a class="site-brand" href="/ar/"><span>${escapeHtml(arabicDraftStrings.logo)}</span></a>
          <div class="site-nav-links">
            <a class="site-nav-link" href="#work">${escapeHtml(arabicDraftStrings.nav.work)}</a>
            <a class="site-nav-link" href="#shop">${escapeHtml(arabicDraftStrings.nav.shop)}</a>
            <a class="site-nav-link" href="#meetups">${escapeHtml(arabicDraftStrings.nav.meetups)}</a>
            <a class="site-nav-link" href="#about">${escapeHtml(arabicDraftStrings.nav.about)}</a>
            <a class="site-nav-link site-nav-contact" href="#contact">${escapeHtml(arabicDraftStrings.nav.contact)}</a>
            <a class="language-toggle" href="/" lang="en" hreflang="en">${escapeHtml(arabicDraftStrings.nav.switchEn)}</a>
          </div>
        </nav>
      </header>`;
  }
  return `
    <header class="site-header">
      <nav class="site-nav wrap" aria-label="Main navigation">
        <a class="site-brand" href="/"><span>${escapeHtml(BRAND_LOGO)}</span></a>
        <div class="site-nav-links">
          <a class="site-nav-link" href="#work">Work</a>
          <a class="site-nav-link" href="#shop">Shop</a>
          <a class="site-nav-link" href="#meetups">Meetups</a>
          <a class="site-nav-link" href="#about">About</a>
          <a class="site-nav-link site-nav-contact" href="#contact">Contact</a>
        </div>
      </nav>
    </header>`;
}

function renderFooter(sameAsUrls) {
  const year = new Date().getFullYear();
  return `
    <footer class="site-footer">
      <div class="footer-inner wrap">
        <a class="site-brand" href="/"><span>${escapeHtml(BRAND_LOGO)}</span></a>
        <div class="footer-location">
          <span>Illustrator, mural artist &amp; freediver · Dahab, South Sinai, Egypt</span>
          <span>© ${year} ${escapeHtml(ARTIST_FACTS.name)}. All rights reserved.</span>
        </div>
        <div class="footer-socials">
          <a href="${escapeHtml(buildWhatsAppUrl())}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a href="mailto:${escapeHtml(ARTIST_FACTS.email)}">Email</a>
          <a href="${escapeHtml(ARTIST_FACTS.dailyDahabListing)}" target="_blank" rel="noopener noreferrer">Daily Dahab</a>
          ${sameAsUrls.filter(u => !u.includes('dailydahab.com') && !u.includes('wa.me')).map(url => {
            const label = url.includes('facebook') ? 'Facebook' : url.includes('tiktok') ? 'TikTok' : url.includes('instagram') ? 'Instagram' : 'Link';
            return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
          }).join('')}
        </div>
      </div>
    </footer>`;
}

function buildHomeJsonLd(settings, upcomingMeetups, sameAsUrls) {
  const graph = [
    {
      '@type': 'ProfessionalService',
      '@id': `${SITE_URL}/#business`,
      name: ARTIST_FACTS.name,
      alternateName: ARTIST_FACTS.alternateName,
      url: `${SITE_URL}/`,
      image: SEO_DEFAULTS.ogImage,
      description: SEO_DEFAULTS.description,
      telephone: ARTIST_FACTS.whatsappNumber,
      email: ARTIST_FACTS.email,
      address: {
        '@type': 'PostalAddress',
        addressLocality: ARTIST_FACTS.locality,
        addressRegion: ARTIST_FACTS.region,
        addressCountry: ARTIST_FACTS.country,
      },
      areaServed: ARTIST_FACTS.areas.map(name => ({ '@type': 'City', name })),
      serviceType: [
        'Underwater and marine life murals',
        'Bedouin and bohemian wall decor',
        'Custom graffiti and calligraphy',
        'Large facade and building painting',
      ],
      sameAs: sameAsUrls,
    },
  ];

  for (const event of upcomingMeetups) {
    const startDate = event.time ? `${event.date}T16:00:00+02:00` : event.date;
    graph.push({
      '@type': 'Event',
      name: event.title || 'Art meetup in Dahab',
      startDate,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name: event.location || 'Dahab, South Sinai',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Dahab',
          addressRegion: 'South Sinai',
          addressCountry: 'EG',
        },
      },
      description: stripTags(event.description || 'Creative art meetup in Dahab, Egypt.'),
      organizer: { '@type': 'Person', name: ARTIST_FACTS.name, url: `${SITE_URL}/` },
      ...(event.imageUrl ? { image: [event.imageUrl] } : {}),
      ...(event.price !== '' && event.price != null ? {
        offers: {
          '@type': 'Offer',
          price: Number(event.price) || 0,
          priceCurrency: event.currency || 'EGP',
          availability: 'https://schema.org/InStock',
          url: event.bookingUrl || buildWhatsAppUrl(`Hi Sanad, I would like to ask about ${event.title}.`),
        },
      } : {}),
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

function buildHomeBody(projects, settings, artworks, upcomingMeetups, sameAsUrls) {
  const heroImage = projects.find(p => p.thumbnailUrl)?.thumbnailUrl
    || settings.heroImages?.[0]
    || settings.heroImage
    || `${SITE_URL}/assets/site-thumbnail.jpeg`;
  const heroSrcSet = buildSrcSet(heroImage, [480, 720, 1080, 1440]);
  const aboutImage = settings.aboutImages?.[0] || settings.aboutImage || heroImage;

  const muralCards = projects.map(p => {
    const title = p.title || 'Mural in Dahab';
    const meta = [p.location, p.year].filter(Boolean).join(' · ');
    const thumb = optimizeImg(p.thumbnailUrl, 700);
    const srcset = buildSrcSet(p.thumbnailUrl, [360, 560, 800]);
    return `
      <a class="mural-card" href="/work/${escapeHtml(p._slug)}/">
        <div class="mural-image-wrap">
          ${thumb ? `<img src="${escapeHtml(thumb)}"${srcset ? ` srcset="${srcset}" sizes="(max-width: 640px) 100vw, 33vw"` : ''} width="700" height="525" loading="lazy" decoding="async" alt="${escapeHtml(`${title}${p.location ? ` mural in ${p.location}` : ' mural by Sanad'}`)}" />` : ''}
        </div>
        <div class="mural-card-copy">
          <h3>${escapeHtml(title)}</h3>
          ${meta ? `<p>${escapeHtml(meta)}</p>` : ''}
        </div>
      </a>`;
  }).join('');

  const artworkCards = artworks.map(art => {
    const title = art.title || 'Original painting';
    const details = [art.size, art.medium].filter(Boolean).join(' · ');
    const price = art.price !== '' && art.price != null ? `${art.price} ${art.currency || 'EGP'}` : '';
    const waUrl = buildWhatsAppUrl(`Hi Sanad, I would like to ask about "${title}".`);
    return `
      <article class="artwork-card">
        <div class="artwork-image">
          ${art.imageUrl ? `<img src="${escapeHtml(optimizeImg(art.imageUrl, 640))}" width="640" height="640" loading="lazy" alt="${escapeHtml(title)}" />` : ''}
          <span class="artwork-status${art.sold ? ' sold' : ''}">${art.sold ? 'Sold' : 'Available'}</span>
        </div>
        <div class="artwork-details">
          <h3>${escapeHtml(title)}</h3>
          ${price ? `<p class="artwork-price">${escapeHtml(price)}</p>` : ''}
          ${details ? `<p>${escapeHtml(details)}</p>` : ''}
          ${art.description ? `<p>${escapeHtml(stripTags(art.description))}</p>` : ''}
          ${!art.sold ? `<a class="text-link" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">Ask on WhatsApp ↗</a>` : ''}
        </div>
      </article>`;
  }).join('');

  const meetupCards = upcomingMeetups.map(ev => {
    const title = ev.title || 'Art meetup in Dahab';
    const wa = ev.bookingUrl || buildWhatsAppUrl(`Hi Sanad, I would like to book a spot for ${title}.`);
    return `
      <article class="meetup-card">
        <div class="meetup-card-content">
          <h3>${escapeHtml(title)}</h3>
          ${ev.description ? `<p>${escapeHtml(stripTags(ev.description))}</p>` : ''}
          <dl class="meetup-details">
            <div><dt>Date</dt><dd>${escapeHtml(ev.date)}</dd></div>
            ${ev.time ? `<div><dt>Time</dt><dd>${escapeHtml(ev.time)}</dd></div>` : ''}
            ${ev.location ? `<div><dt>Place</dt><dd>${escapeHtml(ev.location)}</dd></div>` : ''}
            ${ev.price !== '' && ev.price != null ? `<div><dt>Price</dt><dd>${Number(ev.price) === 0 ? 'Free' : `${escapeHtml(ev.price)} ${escapeHtml(ev.currency || 'EGP')}`}</dd></div>` : ''}
            ${ev.spots ? `<div><dt>Spots</dt><dd>${escapeHtml(ev.spots)}</dd></div>` : ''}
          </dl>
          <a class="button button-yellow" href="${escapeHtml(wa)}" target="_blank" rel="noopener noreferrer">Book a spot ↗</a>
        </div>
      </article>`;
  }).join('');

  return `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <div class="portfolio-site" lang="en" dir="ltr">
      ${renderHeader(false)}
      <main id="main-content">
        <section class="hero-section wrap" id="top">
          <div class="hero-copy">
            <p class="eyebrow">Illustrator, mural artist &amp; freediver · Dahab, South Sinai</p>
            <h1>${escapeHtml(SEO_DEFAULTS.h1)}</h1>
            <p class="hero-description">Hand-painted murals for camps, hotels, restaurants and private spaces across Dahab, Nuweiba, Sharm El Sheikh and Cairo—spanning underwater and marine life murals, Bedouin and bohemian wall decor, custom graffiti and calligraphy, and large facade painting.</p>
            <div class="hero-actions">
              <a class="button button-orange" href="#work">See my work</a>
              <a class="button button-yellow" href="${escapeHtml(buildWhatsAppUrl())}" target="_blank" rel="noopener noreferrer">WhatsApp me</a>
            </div>
          </div>
          <div class="hero-visual">
            <div class="hero-cel-frame">
              <img class="hero-photo" src="${escapeHtml(optimizeImg(heroImage, 900))}"${heroSrcSet ? ` srcset="${heroSrcSet}" sizes="(max-width: 800px) 100vw, 48vw"` : ''} width="900" height="900" fetchpriority="high" decoding="async" alt="Custom mural painted by Sanad in Dahab, South Sinai, Egypt" />
            </div>
          </div>
        </section>

        <section class="works-section wrap" id="work">
          <div class="section-heading">
            <div>
              <p class="eyebrow">Selected murals</p>
              <h2>Walls painted across South Sinai &amp; Egypt</h2>
            </div>
            <p class="section-intro">Filter by underwater and marine life murals, Bedouin and bohemian wall decor, custom graffiti and calligraphy, or large facade and building painting.</p>
          </div>
          <div class="mural-grid" style="--columns: 3">${muralCards}</div>
        </section>

        <section class="commission-section wrap" id="commission">
          <div class="section-heading">
            <div>
              <p class="eyebrow">How a commission works</p>
              <h2>Three simple steps from wall photo to finished mural</h2>
            </div>
          </div>
          <div class="commission-grid">
            ${COMMISSION_STEPS_DRAFT.map(item => `
              <article class="commission-card">
                <span class="commission-step">${escapeHtml(item.step)}</span>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.text)}</p>
              </article>`).join('')}
          </div>
        </section>

        <section class="about-section wrap" id="about">
          <div class="about-image-wrap">
            <img src="${escapeHtml(optimizeImg(aboutImage, 720))}" width="720" height="720" loading="lazy" alt="Mahmoud Sanad, mural artist in Dahab, Egypt" />
          </div>
          <div class="about-copy">
            <p class="eyebrow">About me</p>
            <h2>Hi, I'm Sanad (Mahmoud Sanad)</h2>
            <p class="about-lead">I am an illustrator, mural artist and freediver based in Dahab, South Sinai, Egypt.</p>
            <p>I paint custom walls for camps, hotels, restaurants and private spaces across Dahab, Nuweiba, Sharm El Sheikh and Cairo. Whether a project calls for underwater and marine life murals inspired by the Red Sea, Bedouin and bohemian wall decor, custom graffiti and calligraphy, or large facade and building painting, I design every wall to suit its light, architecture and people.</p>
          </div>
        </section>

        <section class="shop-section wrap" id="shop">
          <div class="section-heading">
            <div>
              <p class="eyebrow">Original art</p>
              <h2>Art for sale</h2>
            </div>
            <p class="section-intro">Hand-painted original pieces made in Dahab. Message Sanad on WhatsApp with the piece title to check availability and arrange collection.</p>
          </div>
          ${artworkCards ? `<div class="artwork-grid">${artworkCards}</div>` : `<p class="empty-state">No original paintings are listed right now. Message me on WhatsApp to ask about currently available pieces.</p>`}
        </section>

        <section class="meetups-section wrap" id="meetups">
          <div class="section-heading">
            <div>
              <p class="eyebrow">Community</p>
              <h2>Art meetups in Dahab</h2>
            </div>
          </div>
          ${meetupCards ? `<div class="meetup-grid">${meetupCards}</div>` : `<p class="empty-state">No meetups are currently scheduled. Message Sanad on WhatsApp if you would like to hear about the next painting gathering in Dahab.</p>`}
        </section>

        <section class="contact-section" id="contact">
          <div class="contact-inner wrap">
            <div class="contact-copy">
              <p class="eyebrow">Get in touch</p>
              <h2>Start a mural conversation</h2>
              <p>Planning a mural for a camp, hotel, café, restaurant or private space in Dahab, Nuweiba, Sharm El Sheikh or Cairo? Send a message directly on WhatsApp or by email.</p>
              <a class="button button-yellow" href="${escapeHtml(buildWhatsAppUrl())}" target="_blank" rel="noopener noreferrer">WhatsApp ${escapeHtml(ARTIST_FACTS.whatsappNumber)}</a>
              <p><a class="contact-email" href="mailto:${escapeHtml(ARTIST_FACTS.email)}">${escapeHtml(ARTIST_FACTS.email)}</a></p>
              <p><a class="text-link" href="${escapeHtml(ARTIST_FACTS.dailyDahabListing)}" target="_blank" rel="noopener noreferrer">View listing on Daily Dahab ↗</a></p>
              ${renderShareLinks(`${SITE_URL}/`, SEO_DEFAULTS.title)}
            </div>
          </div>
        </section>
      </main>
      ${renderFooter(sameAsUrls)}
    </div>`;
}

function buildWorkPageHtml(project, allProjects, headAssets, sameAsUrls) {
  const title = project.title || 'Mural in Dahab';
  const pageTitle = `${title} | Mural by Sanad in Dahab`;
  const rawDesc = stripTags(project.description || '');
  const description = (rawDesc || `${title} — custom mural painted by Sanad${project.location ? ` in ${project.location}` : ' in Dahab, South Sinai, Egypt'}.`).slice(0, 158);
  const canonicalUrl = `${SITE_URL}/work/${project._slug}/`;
  const coverImage = project.thumbnailUrl || SEO_DEFAULTS.ogImage;
  const related = allProjects.filter(p => p._slug !== project._slug).slice(0, 3);
  const mediaImages = (Array.isArray(project.mediaUrls) ? project.mediaUrls : [])
    .map(b => (typeof b === 'string' ? b : b?.type === 'media' ? b.content : ''))
    .filter(u => typeof u === 'string' && u.trim() && !/youtube\.com|youtu\.be/i.test(u));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: title,
    description,
    url: canonicalUrl,
    image: coverImage,
    artform: project.category || 'Mural',
    creator: {
      '@type': 'Person',
      name: ARTIST_FACTS.name,
      alternateName: ARTIST_FACTS.alternateName,
      url: `${SITE_URL}/`,
    },
    ...(project.location ? { contentLocation: { '@type': 'Place', name: project.location } } : {}),
    ...(project.year ? { dateCreated: String(project.year) } : {}),
    ...(project.dimensions ? { size: project.dimensions } : {}),
  };

  const facts = [
    ['Place', project.location],
    ['Year', project.year],
    ['Size', project.dimensions],
    ['Time taken', project.timeTaken],
    ['Client', project.client],
  ].filter(([, val]) => val);

  const body = `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <div class="portfolio-site project-page" lang="en" dir="ltr">
      ${renderHeader(false)}
      <main id="main-content" class="project-main wrap">
        <p><a class="project-back-link" href="/#work">← Back to all murals</a></p>
        <section class="project-intro has-cover">
          <div class="project-intro-copy">
            <p class="eyebrow">Mural project</p>
            <h1 class="project-title">${escapeHtml(title)}</h1>
            ${rawDesc ? `<p class="project-description">${escapeHtml(rawDesc)}</p>` : ''}
            ${renderShareLinks(canonicalUrl, pageTitle)}
          </div>
          ${coverImage ? `
            <figure class="project-cover">
              <img src="${escapeHtml(optimizeImg(coverImage, 1100))}"${buildSrcSet(coverImage, [480, 760, 1100]) ? ` srcset="${buildSrcSet(coverImage, [480, 760, 1100])}" sizes="(max-width: 800px) 100vw, 55vw"` : ''} width="1100" height="825" fetchpriority="high" alt="${escapeHtml(`${title}${project.location ? ` mural in ${project.location}` : ''}`)}" />
            </figure>` : ''}
        </section>

        ${facts.length ? `
          <aside class="project-facts">
            <h2>Project details</h2>
            ${facts.map(([label, val]) => `<div class="project-fact"><span>${escapeHtml(label)}</span><strong>${escapeHtml(val)}</strong></div>`).join('')}
          </aside>` : ''}

        ${mediaImages.length ? `
          <section class="project-gallery">
            <h2>Photos</h2>
            ${mediaImages.map((url, idx) => `<img class="project-media-image" src="${escapeHtml(optimizeImg(url, 1000))}" width="1000" height="750" loading="lazy" decoding="async" alt="${escapeHtml(`${title} — photo ${idx + 1}`)}" />`).join('')}
          </section>` : ''}

        <section class="project-pagination">
          <h2>Related murals</h2>
          <div class="project-pagination-links">
            ${related.map(r => `<a class="project-pagination-card" href="/work/${escapeHtml(r._slug)}/"><strong>${escapeHtml(r.title)}</strong>${r.location ? `<span>${escapeHtml(r.location)}</span>` : ''}</a>`).join('')}
          </div>
        </section>
      </main>
      ${renderFooter(sameAsUrls)}
    </div>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png" />
  <link rel="preconnect" href="https://res.cloudinary.com" crossorigin />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="${escapeHtml(BRAND_LOGO)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(coverImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(coverImage)}" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  ${headAssets}
</head>
<body>
  <div id="root">${body}</div>
</body>
</html>`;
}

function buildArabicDraftHtml(projects, headAssets, sameAsUrls) {
  const s = arabicDraftStrings;
  const robots = ARABIC_PUBLISHED ? 'index, follow, max-image-preview:large' : 'noindex, nofollow';
  const body = `
    <a class="skip-link" href="#main-content">انتقل إلى المحتوى الرئيسي</a>
    <div class="portfolio-site" lang="ar" dir="rtl">
      ${!ARABIC_PUBLISHED ? `<aside class="greeting-bar" role="note"><p>${escapeHtml(s.draftNotice)}</p></aside>` : ''}
      ${renderHeader(true)}
      <main id="main-content">
        <section class="hero-section wrap" id="top">
          <div class="hero-copy">
            <p class="eyebrow">${escapeHtml(s.hero.eyebrow)}</p>
            <h1>${escapeHtml(s.h1)}</h1>
            <p class="hero-description">${escapeHtml(s.hero.subtitle)}</p>
            <div class="hero-actions">
              <a class="button button-orange" href="#work">${escapeHtml(s.hero.ctaWork)}</a>
              <a class="button button-yellow" href="${escapeHtml(buildWhatsAppUrl('أهلاً سند، عايز أسأل عن جدارية.'))}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.hero.ctaWhatsApp)}</a>
            </div>
          </div>
        </section>
        <section class="works-section wrap" id="work">
          <div class="section-heading">
            <div><p class="eyebrow">${escapeHtml(s.work.eyebrow)}</p><h2>${escapeHtml(s.work.title)}</h2></div>
            <p class="section-intro">${escapeHtml(s.work.intro)}</p>
          </div>
          <div class="mural-grid" style="--columns: 3">
            ${projects.slice(0, 12).map(p => `
              <a class="mural-card" href="/work/${escapeHtml(p._slug)}/">
                <div class="mural-card-copy">
                  <h3>${escapeHtml(p.titleAr || p.title)}</h3>
                  ${p.locationAr || p.location ? `<p>${escapeHtml(p.locationAr || p.location)}</p>` : ''}
                </div>
              </a>`).join('')}
          </div>
        </section>
        <section class="commission-section wrap">
          <h2>${escapeHtml(s.commission.title)}</h2>
          <p class="section-intro">${escapeHtml(s.commission.note)}</p>
          <div class="commission-grid">
            ${s.commission.steps.map(st => `<article class="commission-card"><span class="commission-step">${escapeHtml(st.step)}</span><h3>${escapeHtml(st.title)}</h3><p>${escapeHtml(st.text)}</p></article>`).join('')}
          </div>
        </section>
        <section class="about-section wrap" id="about">
          <div class="about-copy">
            <p class="eyebrow">${escapeHtml(s.about.eyebrow)}</p>
            <h2>${escapeHtml(s.about.title)}</h2>
            <p class="about-lead">${escapeHtml(s.about.lead)}</p>
            <p>${escapeHtml(s.about.body)}</p>
          </div>
        </section>
        <section class="shop-section wrap" id="shop">
          <h2>${escapeHtml(s.shop.title)}</h2>
          <p class="empty-state">${escapeHtml(s.shop.empty)}</p>
        </section>
        <section class="meetups-section wrap" id="meetups">
          <h2>${escapeHtml(s.meetups.title)}</h2>
          <p class="empty-state">${escapeHtml(s.meetups.empty)}</p>
        </section>
        <section class="contact-section" id="contact">
          <div class="contact-inner wrap">
            <div class="contact-copy">
              <h2>${escapeHtml(s.contact.title)}</h2>
              <p>${escapeHtml(s.contact.body)}</p>
              <a class="button button-yellow" href="${escapeHtml(buildWhatsAppUrl('أهلاً سند، عايز أسأل عن جدارية.'))}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.contact.whatsapp)}</a>
              <p><a class="contact-email" href="mailto:${escapeHtml(ARTIST_FACTS.email)}">${escapeHtml(ARTIST_FACTS.email)}</a></p>
              <p><a class="text-link" href="${escapeHtml(ARTIST_FACTS.dailyDahabListing)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.contact.listing)}</a></p>
            </div>
          </div>
        </section>
      </main>
      ${renderFooter(sameAsUrls)}
    </div>`;

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(s.seoTitle)}</title>
  <meta name="description" content="${escapeHtml(s.seoDescription)}" />
  <meta name="robots" content="${robots}" />
  <link rel="canonical" href="${SITE_URL}/ar/" />
  <link rel="alternate" hreflang="en" href="${SITE_URL}/" />
  <link rel="alternate" hreflang="ar" href="${SITE_URL}/ar/" />
  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/" />
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
  ${headAssets}
</head>
<body>
  <div id="root">${body}</div>
</body>
</html>`;
}

function build404Html(headAssets) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page not found | Sanad · Murals, Dahab</title>
  <meta name="robots" content="noindex, nofollow" />
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png" />
  ${headAssets}
</head>
<body>
  <div id="root">
    <div class="portfolio-site not-found-page" lang="en" dir="ltr">
      <header class="not-found-header">
        <a href="/" class="not-found-brand">${escapeHtml(BRAND_LOGO)}</a>
        <span class="not-found-index">ERROR / 404</span>
      </header>
      <main class="not-found-content">
        <div class="not-found-card">
          <div class="not-found-number" aria-hidden="true">404</div>
          <h1>Page not found</h1>
          <p class="not-found-message">The page you are looking for does not exist or has moved.</p>
          <a class="button button-orange" href="/">Back to home</a>
        </div>
      </main>
    </div>
  </div>
</body>
</html>`;
}

async function run() {
  const indexPath = path.join(DIST, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error('dist/index.html not found. Run `vite build` first.');
  }
  const templateHtml = fs.readFileSync(indexPath, 'utf8');
  const headAssets = buildHeadAssets(templateHtml);
  const { projects, settings } = await loadData();
  const artworks = getVisibleArtworks(settings);
  const upcomingMeetups = getUpcomingMeetups(settings);
  const sameAsUrls = getSafeSocialUrls(settings);
  const today = new Date().toISOString().slice(0, 10);

  // 1. Write static home page dist/index.html
  const homeBody = buildHomeBody(projects, settings, artworks, upcomingMeetups, sameAsUrls);
  const homeJsonLd = JSON.stringify(buildHomeJsonLd(settings, upcomingMeetups, sameAsUrls));
  let homeHtml = templateHtml.replace('<!-- STATIC_CONTENT_PLACEHOLDER -->', homeBody);
  if (ARABIC_PUBLISHED) {
    homeHtml = homeHtml.replace(
      '<link rel="alternate" hreflang="x-default"',
      `<link rel="alternate" hreflang="ar" href="${SITE_URL}/ar/" />\n  <link rel="alternate" hreflang="x-default"`
    );
  }
  homeHtml = homeHtml.replace('</head>', `  <script type="application/ld+json">${homeJsonLd}</script>\n</head>`);
  fs.writeFileSync(indexPath, homeHtml, 'utf8');

  // 2. Write /work/<slug>/index.html for every published mural
  for (const project of projects) {
    const dir = path.join(DIST, 'work', project._slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), buildWorkPageHtml(project, projects, headAssets, sameAsUrls), 'utf8');
  }

  // 3. Write draft /ar/index.html (noindex until ARABIC_PUBLISHED === true)
  const arDir = path.join(DIST, 'ar');
  fs.mkdirSync(arDir, { recursive: true });
  fs.writeFileSync(path.join(arDir, 'index.html'), buildArabicDraftHtml(projects, headAssets, sameAsUrls), 'utf8');

  // 4. Write real 404.html
  fs.writeFileSync(path.join(DIST, '404.html'), build404Html(headAssets), 'utf8');

  // 5. Write robots.txt
  fs.writeFileSync(
    path.join(DIST, 'robots.txt'),
    `User-agent: *\nAllow: /\nDisallow: /admin\n${ARABIC_PUBLISHED ? '' : 'Disallow: /ar\n'}\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    'utf8'
  );

  // 6. Write sitemap.xml with real URLs (never listing unpublished /ar/)
  const urls = [
    { loc: `${SITE_URL}/`, priority: '1.0', changefreq: 'weekly' },
    ...(ARABIC_PUBLISHED ? [{ loc: `${SITE_URL}/ar/`, priority: '0.9', changefreq: 'weekly' }] : []),
    ...projects.map(p => ({ loc: `${SITE_URL}/work/${p._slug}/`, priority: '0.8', changefreq: 'monthly' })),
  ];
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(u => `  <url>\n    <loc>${escapeHtml(u.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`)
    .join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemapXml, 'utf8');

  // 7. Write a clean static manifest of slugs for client-side redirects (/project/:id -> /work/:slug/)
  const slugMap = {};
  for (const p of projects) {
    if (p.id) slugMap[p.id] = p._slug;
  }
  fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'data', 'work-slugs.json'), JSON.stringify(slugMap), 'utf8');

  console.log(`[generate-static] Wrote /, ${projects.length} /work/<slug>/ pages, /ar/ (draft=${!ARABIC_PUBLISHED}), 404.html, robots.txt, sitemap.xml.`);
}

run().catch(err => {
  console.error('[generate-static] Failed:', err);
  process.exit(1);
});
