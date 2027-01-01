import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const dumpPath = path.join(ROOT, 'projects_dump.json');
const fallbackProjects = fs.existsSync(dumpPath) ? JSON.parse(fs.readFileSync(dumpPath, 'utf8')) : [];

const parseFirestoreValue = value => {
  if (!value) return undefined;
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return value.booleanValue;
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(parseFirestoreValue);
  if ('mapValue' in value) {
    return Object.fromEntries(Object.entries(value.mapValue.fields || {}).map(([key, child]) => [key, parseFirestoreValue(child)]));
  }
  return undefined;
};

let projects = fallbackProjects;
try {
  const response = await fetch('https://firestore.googleapis.com/v1/projects/my-art-portfolio-43d92/databases/(default)/documents/projects');
  if (response.ok) {
    const snapshot = await response.json();
    projects = (snapshot.documents || []).map(document => {
      const fields = Object.fromEntries(Object.entries(document.fields || {}).map(([key, value]) => [key, parseFirestoreValue(value)]));
      return { id: document.name.split('/').pop(), ...fields };
    });
  }
} catch {
  projects = fallbackProjects;
}

const escapeHtml = value => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const stripHtml = value => String(value || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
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
  <section id="portfolio" class="murals-section">
    <h1>Sanad | Artist, Muralist &amp; Painter in Dahab, Egypt</h1>
    <p>Sanad is an Egyptian artist and muralist in Dahab, creating custom murals, portraits, canvas paintings, illustrations, and original artwork. Available for art commissions across Egypt.</p>
    <div class="mural-gallery">${projectCards}</div>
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
  const outDir = path.join(DIST, 'project', project.id);
  fs.mkdirSync(outDir, { recursive: true });
  const detail = `<main class="portfolio-site project-page">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(description)}</p>
    <img src="${escapeHtml(thumb)}" alt="${escapeHtml(title)}" width="1200" height="900" />
  </main>`;
  let html = fs.readFileSync(indexPath, 'utf8').replace(staticHome, detail);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)} | Artist, Muralist &amp; Painter in Dahab, Egypt</title>`);
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

const lastmod = '2026-12-29';
const urls = [
  '<url><loc>https://sanadndahab.com/</loc><lastmod>2026-12-29</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>',
  '<url><loc>https://sanadndahab.com/blog</loc><lastmod>2026-12-29</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>',
  ...published.map(project => `<url><loc>https://sanadndahab.com/project/${encodeURIComponent(project.id)}</loc><lastmod>${lastmod}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`),
];
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
