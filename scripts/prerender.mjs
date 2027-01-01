import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const dumpPath = path.join(ROOT, 'projects_dump.json');
const fallbackProjects = fs.existsSync(dumpPath) ? JSON.parse(fs.readFileSync(dumpPath, 'utf8')) : [];
const FIRESTORE_ROOT = 'https://firestore.googleapis.com/v1/projects/my-art-portfolio-43d92/databases/(default)/documents';

const parseFirestoreValue = value => {
  if (!value) return undefined;
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return value.booleanValue;
  if ('nullValue' in value) return null;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(parseFirestoreValue);
  if ('mapValue' in value) {
    return Object.fromEntries(Object.entries(value.mapValue.fields || {}).map(([key, child]) => [key, parseFirestoreValue(child)]));
  }
  return undefined;
};

let projects = fallbackProjects;
let settings = {};
try {
  const response = await fetch(`${FIRESTORE_ROOT}/projects`);
  if (response.ok) {
    const snapshot = await response.json();
    projects = (snapshot.documents || []).map(document => {
      const fields = Object.fromEntries(Object.entries(document.fields || {}).map(([key, value]) => [key, parseFirestoreValue(value)]));
      return { id: document.name.split('/').pop(), updatedAt: fields.updatedAt || document.updateTime, ...fields };
    });
  }
} catch {
  projects = fallbackProjects;
}

try {
  const response = await fetch(`${FIRESTORE_ROOT}/settings/global`);
  if (response.ok) {
    const document = await response.json();
    settings = Object.fromEntries(Object.entries(document.fields || {}).map(([key, value]) => [key, parseFirestoreValue(value)]));
    settings.updatedAt = settings.updatedAt || document.updateTime;
  }
} catch {
  settings = {};
}

const escapeHtml = value => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const stripHtml = value => String(value || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const slugForPost = post => {
  if (post?.slug) return String(post.slug);
  const title = String(post?.title || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const slug = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug || String(post?.id || 'story');
};
const getShareId = (item, index, fallback) => String(item.id || item.title || item.titleAr || `${fallback}-${index}`);
const lastModified = value => {
  if (!value) return '';
  const date = value.seconds ? new Date(value.seconds * 1000) : new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};
const publicArtworks = (Array.isArray(settings.artworks) ? settings.artworks : [])
  .filter(artwork => artwork.visible !== false && artwork.status !== 'draft');
const publicMeetups = (Array.isArray(settings.meetups) ? settings.meetups : [])
  .filter(meetup => meetup.visible !== false && meetup.status !== 'draft');
const publicPosts = settings.blogEnabled === false ? [] : (Array.isArray(settings.blogPosts) ? settings.blogPosts : [])
  .filter(post => post.visible !== false && post.status !== 'draft' && (post.title || post.titleAr));

const setMeta = (html, attribute, key, value) => {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`<meta\\b(?=[^>]*\\b${attribute}="${escapedKey}")(?=[^>]*\\bcontent="[^"]*")[^>]*>`, 'i');
  const tag = `<meta ${attribute}="${escapeHtml(key)}" content="${escapeHtml(value)}" />`;
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n</head>`);
};

const setCanonical = (html, url) => {
  const pattern = /<link\s+rel="canonical"\s+href="[^"]*"[^>]*\/?\s*>/i;
  const tag = `<link rel="canonical" href="${escapeHtml(url)}" />`;
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n</head>`);
};

const setStructuredData = (html, id, data) => {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  const tag = `<script type="application/ld+json" id="${id}">${json}</script>`;
  const pattern = new RegExp(`<script\\s+type="application/ld\\+json"\\s+id="${id}">[\\s\\S]*?<\\/script>`, 'i');
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n</head>`);
};

const setPageSeo = (html, { title, description, url, image, type = 'website' }) => {
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = setMeta(html, 'name', 'description', description);
  html = setMeta(html, 'property', 'og:type', type);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'property', 'og:title', title);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:image', image);
  html = setMeta(html, 'name', 'twitter:title', title);
  html = setMeta(html, 'name', 'twitter:description', description);
  html = setMeta(html, 'name', 'twitter:image', image);
  return setCanonical(html, url);
};

const published = projects.filter(project => project.status !== 'draft');

const projectCards = published.map(project => {
  const title = escapeHtml(project.title || 'Mural project');
  const location = escapeHtml(project.location || 'Dahab');
  const thumb = project.thumbnailUrl || project.mediaUrls?.find(block => block.type === 'media')?.content || '';
  return `<a class="mural-card" href="/project/${encodeURIComponent(project.id)}">
    <div class="mural-image-wrap">
      <img src="${escapeHtml(thumb)}" alt="${title} - ${location}" loading="lazy" decoding="async" width="1200" height="900" />
    </div>
    <div class="mural-card-content"><h3>${title}</h3><p>${location}</p></div>
  </a>`;
}).join('');

const staticHome = `<main class="portfolio-site">
  <section id="portfolio" class="murals-section" aria-labelledby="home-title">
    <h1 id="home-title">Sanad | Artist, Muralist &amp; Painter in Dahab, Egypt</h1>
    <p>Sanad is an Egyptian artist and muralist based in Dahab. He creates custom murals and wall paintings, portrait paintings, canvas art, illustrations, and original artwork. Available for art commissions in Dahab and across Egypt.</p>
    <h2>Murals, portraits, canvas art, and custom commissions</h2>
    <p>Commission a mural for a home, café, camp, hotel, or business; ask about a painted portrait or canvas artwork; or discuss another custom art idea. Sanad is based in Dahab and considers projects across Egypt.</p>
    <h2>Selected mural projects</h2>
    <div class="mural-gallery">${projectCards}</div>
    <section aria-labelledby="artist-social-title">
      <h2 id="artist-social-title">Follow Sanad’s art</h2>
      <p>See more artwork and updates on Sanad’s social profiles.</p>
      <p><a href="https://www.instagram.com/sanadndahab/" rel="me">Instagram</a> · <a href="https://www.facebook.com/sanadndahab" rel="me">Facebook</a> · <a href="https://www.tiktok.com/@sanadndahab" rel="me">TikTok</a></p>
    </section>
  </section>
</main>`;

const indexPath = path.join(DIST, 'index.html');
if (fs.existsSync(indexPath)) {
  let html = fs.readFileSync(indexPath, 'utf8');
  html = html.replace('<div id="root"></div>', `<div id="root">${staticHome}</div>`);
  fs.writeFileSync(indexPath, html, 'utf8');
}

for (const project of published) {
  const title = project.title || 'Mural project';
  const description = stripHtml(project.description || 'Mural project by Sanad in Dahab, Egypt.');
  const thumb = project.thumbnailUrl || project.mediaUrls?.find(block => block.type === 'media')?.content || 'https://sanadndahab.com/assets/site-thumbnail.jpeg';
  const url = `https://sanadndahab.com/project/${encodeURIComponent(project.id)}`;
  const pageTitle = `${title} | Sanad | Artist, Muralist & Painter in Dahab, Egypt`;
  const outDir = path.join(DIST, 'project', project.id);
  fs.mkdirSync(outDir, { recursive: true });
  const detail = `<main class="portfolio-site project-page">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(description)}</p>
    <img src="${escapeHtml(thumb)}" alt="${escapeHtml(title)} mural by Sanad${project.location ? ` in ${escapeHtml(project.location)}` : ' in Dahab, Egypt'}" width="1200" height="900" />
  </main>`;
  let html = fs.readFileSync(indexPath, 'utf8').replace(staticHome, detail);
  html = setPageSeo(html, { title: pageTitle, description, url, image: thumb, type: 'article' });
  html = setStructuredData(html, 'project-json-ld', {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: title,
    creator: { '@type': 'Person', name: 'Sanad', url: 'https://sanadndahab.com/#artist' },
    description,
    image: thumb,
    artform: project.category || 'Mural and street art',
    contentLocation: { '@type': 'Place', name: project.location || 'Dahab, South Sinai, Egypt' },
    url,
  });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

const blogPath = path.join(DIST, 'blog', 'index.html');
fs.mkdirSync(path.dirname(blogPath), { recursive: true });
const blogItems = publicPosts.map(post => {
  const slug = slugForPost(post);
  const title = post.title || post.titleAr || 'Artist story';
  const excerpt = stripHtml(post.excerpt || post.excerptAr || '');
  const image = post.coverImageUrl ? `<img src="${escapeHtml(post.coverImageUrl)}" alt="${escapeHtml(title)}" loading="lazy" width="1200" height="800" />` : '';
  return `<article><h2><a href="/blog/${encodeURIComponent(slug)}">${escapeHtml(title)}</a></h2>${image}${excerpt ? `<p>${escapeHtml(excerpt)}</p>` : ''}<a href="/blog/${encodeURIComponent(slug)}">Read story</a></article>`;
}).join('\n');
const blogDescription = publicPosts.length
  ? 'Stories and notes about murals, portraits, paintings, art commissions, and life in Dahab and South Sinai.'
  : 'Stories and notes about art and life in Dahab and South Sinai.';
const blogMarkup = `<main class="portfolio-site blog-page"><header><h1>Stories from Dahab &amp; Sinai</h1><p>${escapeHtml(blogDescription)}</p></header>${blogItems || '<p>New stories will appear here soon.</p>'}</main>`;
let blogHtml = fs.readFileSync(indexPath, 'utf8').replace(staticHome, blogMarkup);
blogHtml = setPageSeo(blogHtml, {
  title: 'Stories from Dahab & Sinai | Sanad',
  description: blogDescription,
  url: 'https://sanadndahab.com/blog',
  image: 'https://sanadndahab.com/assets/site-thumbnail.jpeg',
});
fs.writeFileSync(blogPath, blogHtml, 'utf8');

for (const post of publicPosts) {
  const slug = slugForPost(post);
  const title = post.title || post.titleAr || 'Artist story';
  const description = stripHtml(post.excerpt || post.excerptAr || title);
  const image = post.coverImageUrl || 'https://sanadndahab.com/assets/site-thumbnail.jpeg';
  const url = `https://sanadndahab.com/blog/${encodeURIComponent(slug)}`;
  const blocks = (Array.isArray(post.blocks) ? post.blocks : []).map(block => {
    const text = block.text || block.textAr || '';
    if (block.type === 'text' && text.trim()) {
      const tag = block.size === 'heading' ? 'h2' : 'p';
      return `<${tag}>${escapeHtml(text)}</${tag}>`;
    }
    if (block.type === 'image' && /^https?:\/\//i.test(block.url || '')) {
      return `<figure><img src="${escapeHtml(block.url)}" alt="${escapeHtml(block.alt || '')}" loading="lazy" width="1200" height="900" />${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ''}</figure>`;
    }
    if (block.type === 'youtube' && /^https?:\/\//i.test(block.url || '')) {
      return `<p><a href="${escapeHtml(block.url)}">${escapeHtml(block.caption || 'Watch the video for this story')}</a></p>`;
    }
    return '';
  }).join('\n');
  const body = blocks || (post.body ? `<p>${escapeHtml(stripHtml(post.body))}</p>` : '');
  const detail = `<main class="portfolio-site blog-page"><article><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>${image !== 'https://sanadndahab.com/assets/site-thumbnail.jpeg' ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(title)}" width="1200" height="800" />` : ''}${body}</article></main>`;
  const outDir = path.join(DIST, 'blog', slug);
  fs.mkdirSync(outDir, { recursive: true });
  let html = fs.readFileSync(blogPath, 'utf8').replace(/<main class="portfolio-site blog-page">[\s\S]*?<\/main>/, detail);
  html = setPageSeo(html, { title: `${title} | Sanad`, description, url, image, type: 'article' });
  html = setStructuredData(html, 'blog-json-ld', {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    image,
    author: { '@type': 'Person', name: 'Sanad', url: 'https://sanadndahab.com/#artist' },
    mainEntityOfPage: url,
  });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

for (const [index, artwork] of publicArtworks.entries()) {
  const id = getShareId(artwork, index, 'artwork');
  const title = artwork.title || artwork.titleAr || 'Artwork by Sanad';
  const description = stripHtml(artwork.description || artwork.descriptionAr || `${title}, an original artwork by Sanad in Dahab, Egypt.`);
  const image = artwork.imageUrl || 'https://sanadndahab.com/assets/site-thumbnail.jpeg';
  const url = `https://sanadndahab.com/artwork/${encodeURIComponent(id)}`;
  const size = artwork.size ? `<p><strong>Size:</strong> ${escapeHtml(artwork.size)}</p>` : '';
  const detail = `<main class="portfolio-site project-page"><article><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p><img src="${escapeHtml(image)}" alt="${escapeHtml(title)} by artist Sanad" width="1200" height="900" />${size}<p>Original artwork by Sanad, artist and painter based in Dahab, Egypt.</p></article></main>`;
  const outDir = path.join(DIST, 'artwork', id);
  fs.mkdirSync(outDir, { recursive: true });
  let html = fs.readFileSync(indexPath, 'utf8').replace(staticHome, detail);
  html = setPageSeo(html, { title: `${title} | Original Artwork by Sanad`, description, url, image, type: 'article' });
  html = setStructuredData(html, 'artwork-json-ld', {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: title,
    creator: { '@type': 'Person', name: 'Sanad', url: 'https://sanadndahab.com/#artist' },
    description,
    image,
    artform: artwork.category || 'Painting',
    size: artwork.size,
    url,
  });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

for (const [index, meetup] of publicMeetups.entries()) {
  const id = getShareId(meetup, index, 'meetup');
  const title = meetup.title || meetup.titleAr || 'Art meetup in Dahab';
  const description = stripHtml(meetup.description || meetup.descriptionAr || title);
  const image = meetup.imageUrl || 'https://sanadndahab.com/assets/site-thumbnail.jpeg';
  const url = `https://sanadndahab.com/meetup/${encodeURIComponent(id)}`;
  const detail = `<main class="portfolio-site project-page"><article><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p><img src="${escapeHtml(image)}" alt="${escapeHtml(title)}" width="1200" height="900" />${meetup.date ? `<p>Date: ${escapeHtml(meetup.date)}</p>` : ''}${meetup.time ? `<p>Time: ${escapeHtml(meetup.time)}</p>` : ''}${meetup.location ? `<p>Place: ${escapeHtml(meetup.location)}</p>` : ''}</article></main>`;
  const outDir = path.join(DIST, 'meetup', id);
  fs.mkdirSync(outDir, { recursive: true });
  let html = fs.readFileSync(indexPath, 'utf8').replace(staticHome, detail);
  html = setPageSeo(html, { title: `${title} | Sanad`, description, url, image, type: 'article' });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

const adminDir = path.join(DIST, 'admin');
fs.mkdirSync(adminDir, { recursive: true });
let adminHtml = fs.readFileSync(indexPath, 'utf8').replace(staticHome, '');
adminHtml = adminHtml.replace(/<title>[^<]*<\/title>/i, '<title>Portfolio Studio</title>');
adminHtml = setMeta(adminHtml, 'name', 'robots', 'noindex, nofollow');
adminHtml = adminHtml.replace(/<link\s+rel="canonical"\s+href="[^"]*"[^>]*\/?\s*>/i, '');
fs.writeFileSync(path.join(adminDir, 'index.html'), adminHtml, 'utf8');

const notFound = `<main class="portfolio-site project-page"><h1>Page not found</h1><p>The page you are looking for does not exist or has moved.</p><a href="/">Return to the portfolio</a></main>`;
let notFoundHtml = fs.readFileSync(indexPath, 'utf8').replace(staticHome, notFound);
notFoundHtml = notFoundHtml.replace(/<title>[^<]*<\/title>/i, '<title>Page not found | Sanad</title>');
notFoundHtml = setMeta(notFoundHtml, 'name', 'robots', 'noindex, follow');
notFoundHtml = notFoundHtml.replace(/<link\s+rel="canonical"\s+href="[^"]*"[^>]*\/?\s*>/i, '');
fs.writeFileSync(path.join(DIST, '404.html'), notFoundHtml, 'utf8');

const sitemapEntries = [
  { url: 'https://sanadndahab.com/', lastmod: lastModified(settings.updatedAt) },
  ...(publicPosts.length ? [{ url: 'https://sanadndahab.com/blog', lastmod: publicPosts.map(post => lastModified(post.updatedAt || post.createdAt)).filter(Boolean).sort().at(-1) || '' }] : []),
  ...published.map(project => ({ url: `https://sanadndahab.com/project/${encodeURIComponent(project.id)}`, lastmod: lastModified(project.updatedAt || project.createdAt) })),
  ...publicPosts.map(post => ({ url: `https://sanadndahab.com/blog/${encodeURIComponent(slugForPost(post))}`, lastmod: lastModified(post.updatedAt || post.createdAt) })),
  ...publicArtworks.map((artwork, index) => ({ url: `https://sanadndahab.com/artwork/${encodeURIComponent(getShareId(artwork, index, 'artwork'))}`, lastmod: lastModified(artwork.updatedAt || artwork.createdAt) })),
  ...publicMeetups.map((meetup, index) => ({ url: `https://sanadndahab.com/meetup/${encodeURIComponent(getShareId(meetup, index, 'meetup'))}`, lastmod: lastModified(meetup.updatedAt || meetup.createdAt) })),
];
const sitemap = sitemapEntries.map(entry => `<url><loc>${escapeHtml(entry.url)}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''}</url>`);
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.join('\n')}\n</urlset>\n`);
