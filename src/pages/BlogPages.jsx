import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import { getLocalizedValue } from '../lib/contentUtils';
import { getBlogSlug } from '../lib/blogContent';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import ResponsiveImage from '../components/ResponsiveImage';
import ShareLinkButton from '../components/ShareLinkButton';

const getVisiblePosts = settings => (Array.isArray(settings?.blogPosts) ? settings.blogPosts : [])
  .filter(post => post.visible !== false)
  .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));

const BlogIndexPage = () => {
  const { settings, loading } = useSiteSettings();
  const { language, content } = useLanguage();
  const posts = getVisiblePosts(settings);
  const title = language === 'ar' ? 'حكايات من دهب وسينا' : 'Stories from Dahab & Sinai';
  const description = language === 'ar'
    ? 'ملاحظات وحكايات عن الجداريات والفن والحياة في دهب وجنوب سيناء.'
    : 'Notes and stories about murals, art, and life in Dahab and South Sinai.';

  return (
    <div className="portfolio-site blog-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
      <SEO titleOverride={`${title} · SANADNDAHAB`} descriptionOverride={description} />
      <Header />
      <main className="blog-index-main wrap">
        <header className="blog-index-heading">
          <p className="eyebrow">{language === 'ar' ? 'دفتر الفنان' : 'ARTIST JOURNAL'}</p>
          <h1>{title}</h1>
          <p>{description}</p>
          <ShareLinkButton type="blog-index" language={language} />
        </header>
        {loading ? (
          <p className="empty-state">{language === 'ar' ? 'جار تحميل الحكايات…' : 'Loading stories…'}</p>
        ) : settings?.blogEnabled === false ? (
          <p className="empty-state">{language === 'ar' ? 'المدونة غير متاحة حالياً.' : 'The blog is currently unavailable.'}</p>
        ) : posts.length ? (
          <div className="blog-post-grid">
            {posts.map(post => {
              const postTitle = getLocalizedValue(post, 'title', language) || post.title || post.titleAr;
              const excerpt = getLocalizedValue(post, 'excerpt', language);
              return (
                <article className="blog-post-card" key={post.id}>
                  {post.coverImageUrl && (
                    <Link className="blog-post-cover" to={`/blog/${getBlogSlug(post)}`} tabIndex={-1} aria-hidden="true">
                      <ResponsiveImage
                        src={post.coverImageUrl}
                        alt=""
                        sizes="(max-width: 680px) 100vw, (max-width: 980px) 50vw, 33vw"
                        breakpoints={[360, 540, 720, 1000, 1400]}
                      />
                    </Link>
                  )}
                  <div className="blog-post-card-copy">
                    <span className="blog-post-kicker">{language === 'ar' ? 'من دفتر سند' : 'FROM SANAD’S JOURNAL'}</span>
                    <h2><Link to={`/blog/${getBlogSlug(post)}`}>{postTitle}</Link></h2>
                    {excerpt && <p>{excerpt}</p>}
                    <Link className="button button-orange" to={`/blog/${getBlogSlug(post)}`}>
                      {language === 'ar' ? 'اقرأ الحكاية' : 'Read story'} <span aria-hidden="true">↗</span>
                    </Link>
                    <ShareLinkButton type="blog" itemId={getBlogSlug(post)} language={language} />
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="empty-state">{language === 'ar' ? 'الحكايات الجديدة ستظهر هنا قريباً.' : 'New stories will appear here soon.'}</p>
        )}
      </main>
      <Footer />
    </div>
  );
};

const youtubeIdFromUrl = value => {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0] || '';
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      id = url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1] || '';
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
  } catch {
    return '';
  }
};

const BlogBlock = ({ block, language, postTitle, index }) => {
  const text = language === 'ar' && block.textAr?.trim() ? block.textAr : block.text;
  if (block.type === 'text' && text?.trim()) {
    const className = `blog-body-copy blog-body-${block.size || 'normal'}`;
    return block.size === 'heading'
      ? <h2 className={className} dir={language === 'ar' ? 'rtl' : 'ltr'}>{text}</h2>
      : <p className={className} dir={language === 'ar' ? 'rtl' : 'ltr'}>{text}</p>;
  }
  if (block.type === 'image' && block.url) {
    return (
      <figure className="blog-body-figure" key={block.id || index}>
        <ResponsiveImage src={block.url} alt={block.alt || ''} sizes="(max-width: 900px) 100vw, 800px" breakpoints={[360, 640, 900, 1200, 1600]} />
        {block.caption && <figcaption>{block.caption}</figcaption>}
      </figure>
    );
  }
  if (block.type === 'youtube' && block.url) {
    const videoId = youtubeIdFromUrl(block.url);
    return videoId ? (
      <figure className="blog-body-figure blog-video-figure" key={block.id || index}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}`}
          title={block.caption || postTitle}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
        {block.caption && <figcaption>{block.caption}</figcaption>}
      </figure>
    ) : <p className="blog-invalid-video" key={block.id || index}>{block.url}</p>;
  }
  return null;
};

const BlogPostPage = () => {
  const { slug } = useParams();
  const { settings, loading } = useSiteSettings();
  const { language, content } = useLanguage();
  const post = getVisiblePosts(settings).find(item => getBlogSlug(item) === slug);
  const title = post ? getLocalizedValue(post, 'title', language) || post.title || post.titleAr : content.navBlog;
  const description = post ? getLocalizedValue(post, 'excerpt', language) : '';

  if (loading) {
    return (
      <div className="portfolio-site blog-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
        <SEO titleOverride={`${content.navBlog} · SANADNDAHAB`} />
        <Header />
        <main className="blog-index-main wrap"><p className="empty-state">{language === 'ar' ? 'جار تحميل الحكاية…' : 'Loading story…'}</p></main>
        <Footer />
      </div>
    );
  }

  if (!post || settings?.blogEnabled === false) {
    return (
      <div className="portfolio-site blog-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
        <SEO titleOverride={`${content.navBlog} · SANADNDAHAB`} />
        <Header />
        <main className="blog-index-main wrap"><div className="studio-empty blog-not-found"><h1>{language === 'ar' ? 'الحكاية غير موجودة' : 'Story not found'}</h1><Link className="button button-orange" to="/blog">{language === 'ar' ? 'كل الحكايات' : 'All stories'} ↗</Link></div></main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="portfolio-site blog-page" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language === 'ar' ? 'ar-EG' : 'en'}>
      <SEO titleOverride={`${title} · SANADNDAHAB`} descriptionOverride={description || title} imageOverride={post.coverImageUrl || undefined} typeOverride="article" />
      <Header />
      <main className="blog-article-main wrap">
        <Link className="blog-back-link" to="/blog">← {language === 'ar' ? 'كل الحكايات' : 'All stories'}</Link>
        <article className="blog-article">
          <header className="blog-article-heading">
            <p className="eyebrow">{language === 'ar' ? 'من دفتر الفنان' : 'FROM THE ARTIST JOURNAL'}</p>
            <h1>{title}</h1>
            {description && <p className="blog-article-excerpt">{description}</p>}
            <ShareLinkButton type="blog" itemId={getBlogSlug(post)} language={language} />
          </header>
          {post.coverImageUrl && (
            <figure className="blog-article-cover">
              <ResponsiveImage src={post.coverImageUrl} alt={title} lazy={false} fetchPriority="high" sizes="(max-width: 900px) 100vw, 900px" breakpoints={[480, 720, 1000, 1400, 1800]} />
            </figure>
          )}
          <div className="blog-article-body">
            {(post.blocks || []).map((block, index) => <BlogBlock key={block.id || index} block={block} language={language} postTitle={title} index={index} />)}
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export { BlogIndexPage, BlogPostPage };
