import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/LanguageContext';
import { getLocalizedValue } from '../lib/contentUtils';
import { SERVICE_FILTERS, getProjectSlug, matchServiceCategory } from '../config/siteFacts';

const getThumb = (url, width = 700) => {
  if (!url) return '';
  let value = url.trim();
  if (value.includes('cloudinary.com')) {
    value = value
      .replace(/\/upload\/(?:f_[^/]+,q_[^/]+,w_\d+,c_limit\/)?/, '/upload/')
      .replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
  }
  if (/googleusercontent\.com|ggpht\.com/i.test(value)) {
    value = value.replace(/=s\d+[^&]*/gi, '').replace(/=w\d+[^&]*/gi, '');
    return `${value}=s${width}`;
  }
  return value;
};

const getSrcSet = (url) => {
  if (!url) return undefined;
  if (url.includes('cloudinary.com') || /googleusercontent\.com|ggpht\.com/i.test(url)) {
    return [360, 560, 800].map(w => `${getThumb(url, w)} ${w}w`).join(', ');
  }
  return undefined;
};

const PortfolioGallery = ({ sectionId = 'work' }) => {
  const { language, content } = useLanguage();
  const [projects, setProjects] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    const connect = async () => {
      try {
        const [{ collection, onSnapshot, query, where }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('../lib/firebase'),
        ]);
        if (cancelled) return;
        const publishedQuery = query(collection(db, 'projects'), where('status', '==', 'published'));
        unsubscribe = onSnapshot(
          publishedQuery,
          snapshot => {
            const items = [];
            snapshot.forEach(projectDoc => {
              items.push({ id: projectDoc.id, ...projectDoc.data() });
            });
            items.sort((a, b) => {
              if (a.featured !== b.featured) return a.featured ? -1 : 1;
              const orderA = a.sortOrder ?? 99999;
              const orderB = b.sortOrder ?? 99999;
              if (orderA !== orderB) return orderA - orderB;
              return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
            });
            setProjects(items);
            setLoading(false);
            setLoadError(false);
          },
          error => {
            console.error('Failed to load mural projects:', error);
            setLoadError(true);
            setLoading(false);
          }
        );
      } catch (error) {
        console.error('Failed to connect to mural projects:', error);
        if (!cancelled) {
          setLoadError(true);
          setLoading(false);
        }
      }
    };
    connect();
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const filtered = activeFilter === 'all'
    ? projects
    : projects.filter(project => matchServiceCategory(project) === activeFilter);

  return (
    <section className="works-section wrap" id={sectionId} aria-labelledby="works-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{content.worksLabel}</p>
          <h2 id="works-title">{content.worksTitle}</h2>
        </div>
        <p className="section-intro">{content.worksSubtitle}</p>
      </div>

      <div className="gallery-filters" role="tablist" aria-label="Filter murals by service">
        {SERVICE_FILTERS.map(filter => (
          <button
            type="button"
            key={filter.id}
            role="tab"
            className={activeFilter === filter.id ? 'filter-chip active' : 'filter-chip'}
            onClick={() => setActiveFilter(filter.id)}
            aria-selected={activeFilter === filter.id}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mural-grid-uniform" aria-label={content.loading}>
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="mural-skeleton" />)}
        </div>
      ) : loadError ? (
        <p className="empty-state" role="status">{content.galleryError}</p>
      ) : filtered.length === 0 ? (
        <p className="empty-state">
          {activeFilter === 'all'
            ? content.emptyWorks
            : 'No murals are tagged under this service yet. View all work or message Sanad on WhatsApp for examples.'}
        </p>
      ) : (
        <div className="mural-grid-uniform">
          {filtered.map(project => {
            const title = getLocalizedValue(project, 'title', language);
            const location = getLocalizedValue(project, 'location', language);
            const slug = getProjectSlug(project);
            const meta = [location, project.year].filter(Boolean).join(' · ');
            return (
              <Link className="mural-card" key={project.id} to={`/work/${slug}/`}>
                <div className="mural-image-wrap">
                  <img
                    src={getThumb(project.thumbnailUrl, 700)}
                    srcSet={getSrcSet(project.thumbnailUrl)}
                    sizes="(max-width: 600px) 100vw, (max-width: 960px) 50vw, 33vw"
                    width="700"
                    height="525"
                    alt={[title, location ? `mural in ${location}` : 'mural by Sanad'].filter(Boolean).join(' — ')}
                    loading="lazy"
                    decoding="async"
                    onError={event => { event.currentTarget.style.visibility = 'hidden'; }}
                  />
                  {project.featured && <span className="mural-featured">{content.featured}</span>}
                </div>
                <div className="mural-card-copy">
                  <h3>{title || content.navWorks}</h3>
                  {meta && <p>{meta}</p>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default PortfolioGallery;
