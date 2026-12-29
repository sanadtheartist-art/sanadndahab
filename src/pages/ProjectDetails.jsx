import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { getLocalizedValue } from '../lib/contentUtils';
import { ARTIST_FACTS, SITE_URL, getProjectSlug } from '../config/siteFacts';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ResponsiveImage from '../components/ResponsiveImage';
import ShareBar from '../components/ShareBar';
import Lightbox from '../components/Lightbox';
import BeforeAfter from '../components/BeforeAfter';
import YouTubeFacade, { extractYouTubeId } from '../components/YouTubeFacade';

const upgradeImageUrl = url => {
  if (!url) return '';
  const image = url.trim();
  if (image.startsWith('data:')) return image;
  if (image.includes('cloudinary.com')) {
    return image
      .replace(/\/upload\/(?:f_[^/]+,q_[^/]+,w_\d+,c_limit\/)?/, '/upload/')
      .replace('/upload/', '/upload/f_auto,q_auto,w_1200,c_limit/');
  }
  if (/googleusercontent\.com|ggpht\.com/i.test(image)) {
    const upgraded = image.replace(/=s\d+[^&]*/gi, '').replace(/=w\d+[^&]*/gi, '');
    return upgraded.endsWith('=s0') ? upgraded : `${upgraded}=s0`;
  }
  return image;
};

const ProjectDetails = () => {
  const { id, slug } = useParams();
  const lookup = slug || id;
  const navigate = useNavigate();
  const { settings } = useSiteSettings();
  const { language, content } = useLanguage();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allProjects, setAllProjects] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [lookup]);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      setLoading(true);
      try {
        const allSnapshot = await getDocs(
          query(collection(db, 'projects'), where('status', '==', 'published'))
        );
        const items = allSnapshot.docs
          .map(item => ({ id: item.id, ...item.data() }))
          .sort((a, b) => {
            if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
            const orderA = a.sortOrder ?? 9999;
            const orderB = b.sortOrder ?? 9999;
            if (orderA !== orderB) return orderA - orderB;
            return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
          });

        if (cancelled) return;
        setAllProjects(items);

        let found = items.find(item => getProjectSlug(item) === lookup || item.id === lookup);
        if (!found && id) {
          try {
            const single = await getDoc(doc(db, 'projects', id));
            if (single.exists()) {
              found = { id: single.id, ...single.data() };
            }
          } catch (err) {
            if (err?.code !== 'permission-denied') console.error(err);
          }
        }

        if (!found) {
          navigate('/');
          return;
        }
        setProject(found);
      } catch (error) {
        console.error('Failed to load mural project:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchData();
    return () => { cancelled = true; };
  }, [lookup, id, navigate]);

  const projectSlug = project ? getProjectSlug(project) : lookup;
  const canonicalUrl = `${SITE_URL}/work/${projectSlug}/`;

  useEffect(() => {
    if (!project) return;
    const title = getLocalizedValue(project, 'title', language) || project.title;
    const rawDesc = (getLocalizedValue(project, 'description', language) || '').replace(/<[^>]*>/g, '').trim();
    const description = (rawDesc || `${title} — custom mural painted by Sanad${project.location ? ` in ${project.location}` : ' in Dahab, South Sinai, Egypt'}.`).slice(0, 158);
    const projectLocation = getLocalizedValue(project, 'location', language) || '';
    const pageTitle = `${title} | Mural by Sanad in Dahab`;
    const shareImage = project.thumbnailUrl || `${SITE_URL}/assets/site-thumbnail.jpeg`;
    document.title = pageTitle;

    const setMeta = (selector, attribute, value, metaContent) => {
      let meta = document.querySelector(selector);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attribute, value);
        document.head.appendChild(meta);
      }
      meta.content = metaContent;
    };
    setMeta('meta[name="description"]', 'name', 'description', description);
    document.querySelector('meta[name="keywords"]')?.remove();
    setMeta('meta[property="og:type"]', 'property', 'og:type', 'article');
    setMeta('meta[property="og:title"]', 'property', 'og:title', pageTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[property="og:image"]', 'property', 'og:image', shareImage);
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', shareImage);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', pageTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let projectSchema = document.getElementById('project-json-ld');
    if (!projectSchema) {
      projectSchema = document.createElement('script');
      projectSchema.type = 'application/ld+json';
      projectSchema.id = 'project-json-ld';
      document.head.appendChild(projectSchema);
    }
    projectSchema.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'VisualArtwork',
      name: title,
      creator: {
        '@type': 'Person',
        name: ARTIST_FACTS.name,
        alternateName: ARTIST_FACTS.alternateName,
        url: `${SITE_URL}/`,
      },
      description,
      image: shareImage,
      artform: project.category || 'Mural',
      ...(projectLocation ? { contentLocation: { '@type': 'Place', name: projectLocation } } : {}),
      ...(project.year ? { dateCreated: String(project.year) } : {}),
      ...(project.dimensions ? { size: project.dimensions } : {}),
      inLanguage: language === 'ar' ? 'ar' : 'en',
      url: canonicalUrl,
    });
    return () => document.getElementById('project-json-ld')?.remove();
  }, [project, language, canonicalUrl, settings?.artistName]);

  const galleryImages = useMemo(() => {
    if (!project) return [];
    const title = getLocalizedValue(project, 'title', language) || project.title || 'Mural';
    const list = [];
    if (project.thumbnailUrl) {
      list.push({ src: upgradeImageUrl(project.thumbnailUrl), alt: `${title} — cover photo` });
    }
    for (const block of (Array.isArray(project.mediaUrls) ? project.mediaUrls : [])) {
      const rawUrl = typeof block === 'string' ? block : block?.type === 'media' ? block.content : '';
      if (rawUrl?.trim() && !extractYouTubeId(rawUrl)) {
        list.push({ src: upgradeImageUrl(rawUrl), alt: `${title} — detail photo ${list.length + 1}` });
      }
    }
    return list;
  }, [project, language]);

  if (loading || !project) {
    return (
      <div className="portfolio-site project-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar' : 'en'}>
        <Header />
        <main className="project-main wrap" style={{ paddingBlock: '80px' }}>
          <p className="empty-state">{content.loading}…</p>
        </main>
        <Footer />
      </div>
    );
  }

  const title = getLocalizedValue(project, 'title', language) || project.title;
  const description = getLocalizedValue(project, 'description', language);
  const location = getLocalizedValue(project, 'location', language);
  const category = getLocalizedValue(project, 'category', language);
  const currentIndex = allProjects.findIndex(item => item.id === project.id);
  const relatedProjects = allProjects.filter(item => item.id !== project.id).slice(0, 3);
  const previousProject = currentIndex > 0 ? allProjects[currentIndex - 1] : null;
  const nextProject = currentIndex >= 0 && currentIndex < allProjects.length - 1 ? allProjects[currentIndex + 1] : null;
  const metaLine = [location, project.year, category].filter(Boolean).join(' · ');
  const detailRows = [
    [content.projectLocation, location],
    [content.projectYear, project.year],
    [content.projectScale, project.dimensions],
    ['Time taken', project.timeTaken],
    [content.projectClient, project.client],
  ].filter(([, value]) => value);

  const openPhoto = (url) => {
    const idx = galleryImages.findIndex(img => img.src === url);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  const renderBlock = (block, index, isFirst) => {
    const rawUrl = typeof block === 'string' ? block : block?.type === 'media' ? block.content : '';
    if (rawUrl?.trim()) {
      const ytId = extractYouTubeId(rawUrl);
      if (ytId) {
        return <YouTubeFacade key={index} videoId={ytId} title={`${title} video`} />;
      }
      const upgraded = upgradeImageUrl(rawUrl);
      return (
        <button
          key={index}
          type="button"
          onClick={() => openPhoto(upgraded)}
          style={{ border: 0, padding: 0, background: 'transparent', cursor: 'zoom-in', width: '100%' }}
          aria-label={`Enlarge ${title} photo`}
        >
          <ResponsiveImage
            className="project-media-image"
            src={upgraded}
            alt={`${title}${location ? ` — mural in ${location}` : ''}`}
            width={1000}
            height={750}
            lazy={!isFirst}
            fetchPriority={isFirst ? 'high' : 'auto'}
            sizes="(max-width: 800px) 100vw, 65vw"
            breakpoints={[400, 640, 900, 1200, 1600]}
          />
        </button>
      );
    }
    if (block?.type === 'text' && block.content?.trim()) {
      const text = language === 'ar' && block.contentAr?.trim() ? block.contentAr : block.content;
      return <p key={index} className="project-story-text" dir={language === 'ar' ? 'rtl' : 'ltr'}>{text}</p>;
    }
    if (block?.type === 'embed' && block.content?.trim()) {
      const ytId = extractYouTubeId((block.content.match(/https?:\/\/[^\s"'<>]+/i) || [])[0] || '');
      if (ytId) {
        return <YouTubeFacade key={index} videoId={ytId} title={`${title} video`} />;
      }
    }
    return null;
  };

  return (
    <div className="portfolio-site project-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar' : 'en'}>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Header />
      <main id="main-content" className="project-main">
        <div className="wrap" style={{ paddingTop: '24px' }}>
          <Link className="project-back-link" to="/#work">
            <span aria-hidden="true">{language === 'ar' ? '→' : '←'}</span>
            {content.projectBack}
          </Link>
        </div>

        <section className={`project-intro wrap ${project.thumbnailUrl ? 'has-cover' : 'no-cover'}`}>
          <div className="project-intro-copy">
            <p className="eyebrow">{content.projectEyebrow}</p>
            <h1 className="project-title">{title}</h1>
            {metaLine && <p className="project-meta">{metaLine}</p>}
            {description && <p className="project-description">{description}</p>}
            <ShareBar url={canonicalUrl} title={`${title} | Mural by Sanad in Dahab`} language={language} />
          </div>
          {project.thumbnailUrl && (
            <figure className="project-cover">
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                style={{ border: 0, padding: 0, background: 'transparent', cursor: 'zoom-in', width: '100%', height: '100%', position: 'absolute', inset: 0 }}
                aria-label={`Enlarge ${title} cover photo`}
              >
                <ResponsiveImage
                  src={upgradeImageUrl(project.thumbnailUrl)}
                  alt={`${title}${location ? ` mural in ${location}` : ''}`}
                  width={1100}
                  height={825}
                  lazy={false}
                  fetchPriority="high"
                  sizes="(max-width: 800px) 100vw, 45vw"
                  breakpoints={[400, 640, 900, 1200, 1600]}
                />
              </button>
              <figcaption>{content.projectCoverLabel}</figcaption>
            </figure>
          )}
        </section>

        <div className="wrap">
          <BeforeAfter beforeUrl={project.beforeImageUrl} afterUrl={project.afterImageUrl} title={title} />
        </div>

        <div className="project-detail-grid wrap">
          {detailRows.length > 0 && (
            <aside className="project-facts">
              <h2>{content.projectFacts}</h2>
              {detailRows.map(([label, value]) => (
                <div className="project-fact" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </aside>
          )}

          <section className="project-gallery" id="project-gallery" aria-label={content.projectGalleryLabel}>
            <div className="project-gallery-heading">
              <p className="eyebrow">{content.projectGalleryLabel}</p>
            </div>
            {(Array.isArray(project.mediaUrls) ? project.mediaUrls : []).map((block, index) => (
              renderBlock(block, index, index === 0 && !project.thumbnailUrl)
            ))}
          </section>
        </div>

        <nav className="project-pagination wrap" aria-label={content.projectNavigation}>
          <Link className="project-return-link" to="/#work">
            ← {content.projectSeeMore}
          </Link>
          <div className="project-pagination-links">
            {(previousProject || nextProject) ? (
              <>
                {previousProject && (
                  <Link to={`/work/${getProjectSlug(previousProject)}/`} className="project-pagination-card">
                    <span>← {content.projectPrevious}</span>
                    <strong>{getLocalizedValue(previousProject, 'title', language) || previousProject.title}</strong>
                  </Link>
                )}
                {nextProject && (
                  <Link to={`/work/${getProjectSlug(nextProject)}/`} className="project-pagination-card">
                    <span>{content.projectNext} →</span>
                    <strong>{getLocalizedValue(nextProject, 'title', language) || nextProject.title}</strong>
                  </Link>
                )}
              </>
            ) : (
              relatedProjects.map(rel => (
                <Link key={rel.id} to={`/work/${getProjectSlug(rel)}/`} className="project-pagination-card">
                  <span>Related mural</span>
                  <strong>{getLocalizedValue(rel, 'title', language) || rel.title}</strong>
                </Link>
              ))
            )}
          </div>
        </nav>
      </main>
      <Footer />

      {lightboxIndex !== null && (
        <Lightbox
          images={galleryImages}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={setLightboxIndex}
          title={title}
        />
      )}
    </div>
  );
};

export default ProjectDetails;
