import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { getLocalizedValue } from '../lib/contentUtils';
import { siteAssets } from '../config/siteAssets';
import { CelCornerMarks } from '../components/CartoonAccents';
import ResponsiveImage from '../components/ResponsiveImage';
import ShareLinkButton from '../components/ShareLinkButton';

const upgradeImageUrl = url => {
  if (!url) return '';
  const image = url.trim();
  if (image.startsWith('data:')) return image;
  if (image.includes('cloudinary.com')) {
    return image.replace(/\/upload\/(?:f_[^/]+,q_[^/]+,w_\d+,c_limit\/)?/, '/upload/f_auto,q_65,w_1200,c_limit/');
  }
  if (/googleusercontent\.com|ggpht\.com/i.test(image)) {
    const upgraded = image.replace(/=s\d+[^&]*/gi, '').replace(/=w\d+[^&]*/gi, '');
    return upgraded.endsWith('=s0') ? upgraded : `${upgraded}=s0`;
  }
  return image;
};

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { settings } = useSiteSettings();
  const { language, content, toggleLanguage } = useLanguage();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allProjects, setAllProjects] = useState([]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const snapshot = await getDoc(doc(db, 'projects', id));
        if (snapshot.exists()) {
          setProject({ id: snapshot.id, ...snapshot.data() });
        } else {
          navigate('/');
          return;
        }

        const allSnapshot = await getDocs(
          query(collection(db, 'projects'), where('status', '==', 'published'))
        );
        const items = allSnapshot.docs
          .map(item => ({ id: item.id, ...item.data() }))
          .sort((a, b) => {
            const orderA = a.sortOrder ?? 9999;
            const orderB = b.sortOrder ?? 9999;
            if (orderA !== orderB) return orderA - orderB;
            return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
          });
        setAllProjects(items);
      } catch (error) {
        console.error('Failed to load mural project:', error);
        if (error?.code === 'permission-denied') {
          navigate('/');
          return;
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, navigate]);

  useEffect(() => {
    if (!project) return;
    const title = getLocalizedValue(project, 'title', language) || project.title;
    const description = (getLocalizedValue(project, 'description', language) || content.seoDescription)
      .replace(/<[^>]*>/g, '')
      .slice(0, 300);
    const projectLocation = getLocalizedValue(project, 'location', language) || 'Dahab, South Sinai';
    const projectCategory = getLocalizedValue(project, 'category', language);
    const pageTitle = `${title} | ${settings?.artistName || 'Sanad'}`;
    const siteUrl = (settings?.canonicalUrl || window.location.origin).replace(/\/$/, '');
    const shareImage = project.thumbnailUrl || `${siteUrl}${siteAssets.socialThumbnailPath}`;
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
    setMeta('meta[name="keywords"]', 'name', 'keywords', [title, projectCategory, projectLocation, 'Dahab mural', 'Dahab street art', 'South Sinai artist', 'Egypt mural art'].filter(Boolean).join(', '));
    setMeta('meta[property="og:type"]', 'property', 'og:type', 'article');
    setMeta('meta[property="og:title"]', 'property', 'og:title', pageTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[property="og:image"]', 'property', 'og:image', shareImage);
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', shareImage);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', pageTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    if (settings?.canonicalUrl) {
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = `${settings.canonicalUrl.replace(/\/$/, '')}${window.location.pathname}`;
    }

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
      creator: { '@type': 'Person', name: settings?.artistName || 'Sanad' },
      description,
      image: shareImage,
      artform: projectCategory || 'Mural and street art',
      contentLocation: { '@type': 'Place', name: projectLocation },
      inLanguage: language === 'ar' ? 'ar-EG' : 'en',
      url: `${siteUrl}${window.location.pathname}`,
    });
    return () => document.getElementById('project-json-ld')?.remove();
  }, [project, language, content.seoDescription, settings?.artistName, settings?.canonicalUrl]);

  if (loading) {
    return (
      <div className="portfolio-site project-loading" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <span className="project-loading-mark" aria-hidden="true">✳</span>
        <p>{content.loading}</p>
      </div>
    );
  }

  if (!project) return null;

  const projectTitle = item => getLocalizedValue(item, 'title', language) || item.title;
  const title = projectTitle(project);
  const description = getLocalizedValue(project, 'description', language);
  const location = getLocalizedValue(project, 'location', language);
  const category = getLocalizedValue(project, 'category', language);
  const currentIndex = allProjects.findIndex(item => item.id === id);
  const previousProject = currentIndex > 0 ? allProjects[currentIndex - 1] : null;
  const nextProject = currentIndex >= 0 && currentIndex < allProjects.length - 1
    ? allProjects[currentIndex + 1]
    : null;
  const metaLine = [location, project.year, category].filter(Boolean).join(' · ');
  const detailRows = [
    [content.projectClient, project.client],
    [content.projectScale, project.dimensions],
    [content.projectLocation, location],
    [content.projectYear, project.year],
  ].filter(([, value]) => value);

  const renderBlock = (block, index, isFirst) => {
    if (typeof block === 'string') {
      if (!block.trim()) return null;
      return (
        <ResponsiveImage
          key={index}
          className="project-media-image"
          src={upgradeImageUrl(block)}
          alt={`${title} — ${content.projectGalleryLabel}`}
          lazy={!isFirst}
          fetchPriority={isFirst ? 'high' : 'auto'}
          sizes="(max-width: 800px) 100vw, 65vw"
          breakpoints={[400, 640, 900, 1200, 1600]}
        />
      );
    }
    if (block?.type === 'media' && block.content?.trim()) {
      return (
        <ResponsiveImage
          key={index}
          className="project-media-image"
          src={upgradeImageUrl(block.content)}
          alt={`${title} — ${content.projectGalleryLabel}`}
          lazy={!isFirst}
          fetchPriority={isFirst ? 'high' : 'auto'}
          sizes="(max-width: 800px) 100vw, 65vw"
          breakpoints={[400, 640, 900, 1200, 1600]}
        />
      );
    }
    if (block?.type === 'text' && block.content?.trim()) {
      const text = language === 'ar' && block.contentAr?.trim() ? block.contentAr : block.content;
      return (
        <div
          key={index}
          className="project-story-text"
          dir={language === 'ar' ? 'rtl' : 'ltr'}
          dangerouslySetInnerHTML={{ __html: text.replace(/\n/g, '<br>') }}
        />
      );
    }
    if (block?.type === 'embed' && block.content?.trim()) {
      let code = block.content;
      if (code.includes('youtube.com/embed/') || code.includes('youtu.be/')) {
        code = code.replace(/<iframe\s/i, '<iframe style="width:100%;aspect-ratio:16/9;display:block;" ');
      }
      return <div key={index} className="project-embed" dangerouslySetInnerHTML={{ __html: code }} />;
    }
    return null;
  };

  return (
    <div className="portfolio-site project-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
      <header className="project-header">
        <div className="project-header-inner wrap">
          <Link className="project-back-link" to="/">
            <span aria-hidden="true">{language === 'ar' ? '→' : '←'}</span>
            {content.projectBack}
          </Link>
          <h1 className="project-header-title">{title}</h1>
          <div className="project-header-actions">
            <button type="button" className="language-toggle" onClick={toggleLanguage} aria-label={content.switchLanguage}>
              {content.switchLanguage}
            </button>
            <div className="project-header-arrows">
              {previousProject ? (
                <Link to={`/project/${previousProject.id}`} aria-label={content.projectPrevious}>←</Link>
              ) : <span aria-hidden="true">←</span>}
              {nextProject ? (
                <Link to={`/project/${nextProject.id}`} aria-label={content.projectNext}>→</Link>
              ) : <span aria-hidden="true">→</span>}
            </div>
          </div>
        </div>
      </header>

      <main className="project-main">
        <section className={`project-intro wrap ${project.thumbnailUrl ? 'has-cover' : 'no-cover'}`}>
          <div className="project-intro-copy">
            <p className="eyebrow">{content.projectEyebrow}</p>
            <h1 className="project-title">{title}</h1>
            {metaLine && <p className="project-meta">{metaLine}</p>}
            {description && <p className="project-description">{description}</p>}
            <ShareLinkButton type="project" itemId={id} language={language} />
          </div>
          {project.thumbnailUrl && (
            <figure className="project-cover">
              <CelCornerMarks />
              <ResponsiveImage
                src={upgradeImageUrl(project.thumbnailUrl)}
                alt={title}
                lazy={false}
                fetchPriority="high"
                sizes="(max-width: 800px) 100vw, 45vw"
                breakpoints={[400, 640, 900, 1200, 1600]}
              />
              <figcaption>{content.projectCoverLabel}</figcaption>
            </figure>
          )}
        </section>

        <div className="project-detail-grid wrap">
          {detailRows.length > 0 && (
            <aside className="project-facts">
              <h2>{content.projectFacts}</h2>
              {detailRows.map(([label, value], index) => (
                <div className="project-fact" key={label} style={{ '--fact-accent': ['#ff6845', '#ffd740', '#b87cff', '#37d9e8'][index % 4] }}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </aside>
          )}

          <section className="project-gallery" id="project-gallery" aria-label={content.projectGalleryLabel}>
            <div className="project-gallery-heading">
              <p className="eyebrow">{content.projectGalleryLabel}</p>
              <span aria-hidden="true">✳</span>
            </div>
            {(Array.isArray(project.mediaUrls) ? project.mediaUrls : []).map((block, index) => (
              renderBlock(block, index, index === 0 && !project.thumbnailUrl)
            ))}
          </section>
        </div>

        <nav className="project-pagination wrap" aria-label={content.projectNavigation}>
          <Link className="project-return-link" to="/">
            <span aria-hidden="true">↖</span>
            {content.projectSeeMore}
          </Link>
          <div className="project-pagination-links">
            {previousProject && (
              <Link to={`/project/${previousProject.id}`} className="project-pagination-card">
                <span>← {content.projectPrevious}</span>
                <strong>{projectTitle(previousProject)}</strong>
              </Link>
            )}
            {nextProject && (
              <Link to={`/project/${nextProject.id}`} className="project-pagination-card">
                <span>{content.projectNext} →</span>
                <strong>{projectTitle(nextProject)}</strong>
              </Link>
            )}
          </div>
        </nav>
      </main>
      <footer className="site-footer">
        <div className="footer-inner wrap">
          <span className="footer-location">{content.footerTagline}</span>
          <Link className="project-back-link" to="/">{content.projectBack}</Link>
        </div>
      </footer>
    </div>
  );
};

export default ProjectDetails;
