import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/LanguageContext';
import { getLocalizedValue } from '../lib/contentUtils';

const getThumb = (url) => {
  if (!url) return '';
  let value = url.trim();
  if (value.includes('cloudinary.com')) {
    value = value.replace(/\/upload\/(?:f_[^/]+,q_[^/]+,w_\d+,c_limit\/)?/, '/upload/f_auto,q_55,w_700,c_limit/');
  }
  if (/googleusercontent\.com|ggpht\.com/i.test(value)) {
    value = value.replace(/=s\d+[^&]*/gi, '').replace(/=w\d+[^&]*/gi, '');
    if (!value.endsWith('=s700')) value += '=s700';
  }
  return value;
};

function useColumns() {
  const [columns, setColumns] = useState(3);

  useEffect(() => {
    const update = () => setColumns(window.innerWidth < 900 ? 2 : 3);
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  return columns;
}

const PortfolioGallery = ({ sectionId = 'works' }) => {
  const { language, content } = useLanguage();
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const columnsCount = useColumns();

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    const connect = async () => {
      try {
        const [{ collection, onSnapshot }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('../lib/firebase'),
        ]);
        if (cancelled) return;
        unsubscribe = onSnapshot(collection(db, 'projects'), snapshot => {
          const items = [];
          const cats = new Set();
          snapshot.forEach(projectDoc => {
            const project = { id: projectDoc.id, ...projectDoc.data() };
            if (project.status !== 'draft') {
              items.push(project);
              if (project.category) cats.add(project.category);
            }
          });
          items.sort((a, b) => {
            if (a.featured !== b.featured) return a.featured ? -1 : 1;
            const orderA = a.sortOrder ?? 99999;
            const orderB = b.sortOrder ?? 99999;
            if (orderA !== orderB) return orderA - orderB;
            return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
          });
          setProjects(items);
          setCategories([...cats]);
          setLoading(false);
          setLoadError(false);
        }, error => {
          console.error('Failed to load mural projects:', error);
          setLoadError(true);
          setLoading(false);
        });
      } catch (error) {
        console.error('Failed to connect to mural projects:', error);
        if (!cancelled) {
          setLoadError(true);
          setLoading(false);
        }
      }
    };
    const supportsIdleCallback = typeof window.requestIdleCallback === 'function';
    const connectTask = supportsIdleCallback
      ? window.requestIdleCallback(connect, { timeout: 1200 })
      : window.setTimeout(connect, 350);
    return () => {
      cancelled = true;
      if (supportsIdleCallback) window.cancelIdleCallback?.(connectTask);
      else window.clearTimeout(connectTask);
      unsubscribe();
    };
  }, []);

  const filtered = activeFilter === 'all' ? projects : projects.filter(project => project.category === activeFilter);
  const groupedProjects = Array.from({ length: columnsCount }, () => []);
  filtered.forEach((project, index) => groupedProjects[index % columnsCount].push(project));

  return (
    <section className="works-section wrap" id={sectionId} aria-labelledby="works-title">
      <div className="section-heading" data-reveal="true">
        <div>
          <p className="eyebrow">{content.worksLabel}</p>
          <h2 id="works-title">{content.worksTitle}</h2>
        </div>
        <p className="section-intro">{content.worksSubtitle}</p>
      </div>

      {categories.length > 1 && (
        <div className="gallery-filters" aria-label={content.worksTitle}>
          <button type="button" className={activeFilter === 'all' ? 'filter-chip active' : 'filter-chip'} onClick={() => setActiveFilter('all')} aria-pressed={activeFilter === 'all'}>
            {content.allWorks}
          </button>
          {categories.map(category => (
            <button type="button" key={category} className={activeFilter === category ? 'filter-chip active' : 'filter-chip'} onClick={() => setActiveFilter(category)} aria-pressed={activeFilter === category}>
              {getLocalizedValue(projects.find(project => project.category === category), 'category', language) || category}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="mural-grid" style={{ '--columns': columnsCount }} aria-label={content.loading}>
          {Array.from({ length: columnsCount * 2 }, (_, index) => <div key={index} className="mural-skeleton" />)}
        </div>
      ) : loadError ? (
        <p className="empty-state" role="status">{content.galleryError}</p>
      ) : filtered.length === 0 ? (
        <p className="empty-state">{content.emptyWorks}</p>
      ) : (
        <div className="mural-grid" style={{ '--columns': columnsCount }}>
          {groupedProjects.map((group, groupIndex) => (
            <div className="mural-column" key={groupIndex}>
              {group.map((project, itemIndex) => {
                const title = getLocalizedValue(project, 'title', language);
                const location = getLocalizedValue(project, 'location', language);
                const category = getLocalizedValue(project, 'category', language);
                const delayMs = Math.min((groupIndex + itemIndex) * 55, 280);
                return (
                  <Link
                    className="mural-card"
                    key={project.id}
                    to={`/project/${project.id}`}
                    data-reveal={(groupIndex + itemIndex) % 2 === 0 ? 'pop' : 'tilt-right'}
                    style={{ '--reveal-delay': `${delayMs}ms` }}
                  >
                    <div className="mural-image-wrap">
                      <img
                        src={getThumb(project.thumbnailUrl)}
                        alt={[title, location].filter(Boolean).join(' — ')}
                        loading="lazy"
                        decoding="async"
                        width="1200"
                        height="900"
                        onError={event => { event.currentTarget.style.visibility = 'hidden'; }}
                      />
                      {project.featured && <span className="mural-featured">{content.featured} ✳</span>}
                      <span className="mural-card-stamp" aria-hidden="true">
                        {language === 'ar' ? 'شوف ↗' : 'VIEW ↗'}
                      </span>
                      <div className="mural-card-copy">
                        <h3>{title || content.navWorks}</h3>
                        <p>{[location, project.year].filter(Boolean).join(' · ')}</p>
                        {category && <span className="mural-category">{category}</span>}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      )}
      <span className="section-index" aria-hidden="true">01 / DAHAB</span>
      <span className="section-spark" aria-hidden="true">✳</span>
    </section>
  );
};

export default PortfolioGallery;
