import React, { Fragment, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSiteSettings } from '../lib/SiteContext';
import { useLanguage } from '../lib/LanguageContext';
import AboutSection from './AboutSection';
import PortfolioGallery from './PortfolioGallery';
import ArtShopSection from './ArtShopSection';
import MeetupSection from './MeetupSection';
import ContactSection from './ContactSection';
import FaqSection from './FaqSection';
import SupportArtistSection from './SupportArtistSection';
import ResponsiveImage from './ResponsiveImage';

// ---------- helpers ----------
const upgradeImageUrl = (url) => {
  if (!url) return '';
  const u = url.trim();
  if (u.startsWith('data:')) return u;
  if (/googleusercontent\.com|ggpht\.com/i.test(u)) {
    let out = u.replace(/=s\d+[^&]*/gi, '').replace(/=w\d+[^&]*/gi, '');
    if (!out.endsWith('=s0')) out += '=s0';
    return out;
  }
  return u;
};

// Stats count-up animation
function animateStat(el) {
  const raw = el.textContent.trim();
  const match = raw.match(/^(\d+)(.*)$/);
  if (!match) return;
  const num = parseInt(match[1], 10);
  const suffix = match[2] || '';
  const obs = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    const start = performance.now();
    const dur = 1200;
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(num * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    obs.disconnect();
  }, { threshold: 0.5 });
  obs.observe(el);
}

// ---------- Stats section ----------
const StatsSection = ({ settings, sec }) => {
  const stats = settings.stats || [];
  if (!stats.length) return null;
  return (
    <div
      id={sec.id || 'stats'}
      className="flex flex-wrap justify-center gap-12 py-16 px-6 max-w-5xl mx-auto"
    >
      {stats.map((s, i) => (
        <div key={i} className="text-center">
          <div
            className="text-4xl md:text-5xl font-display text-accent mb-2"
            ref={(el) => { if (el) animateStat(el); }}
          >
            {s.value || '—'}
          </div>
          <div className="text-sm tracking-widest uppercase text-dim">{s.label || ''}</div>
        </div>
      ))}
    </div>
  );
};

// ---------- Custom code block (shadow-DOM) ----------
const CustomCodeBlock = ({ sec }) => {
  const hostRef = useRef(null);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = '';
    const root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    if (sec.customCss) {
      const style = document.createElement('style');
      style.textContent = sec.customCss;
      root.appendChild(style);
    }
    if (sec.customHtml) {
      const wrap = document.createElement('div');
      wrap.className = 'custom-code-root';
      wrap.innerHTML = sec.customHtml;
      root.appendChild(wrap);
    }
    if (sec.customJs) {
      const script = document.createElement('script');
      script.textContent = `try {\n${sec.customJs}\n} catch(e){ console.error('Custom block JS:', e); }`;
      root.appendChild(script);
    }
  }, [sec]);

  return <div ref={hostRef} className="custom-code-host w-full" />;
};

// ---------- Custom section ----------
const CustomSection = ({ sec }) => {
  const useCode = sec.customUseCode && (sec.customHtml || sec.customCss || sec.customJs);

  if (useCode) {
    return (
      <section
        id={sec.id}
        className={`py-24 ${sec.customLayout === 'full' ? 'w-full' : 'max-w-7xl mx-auto px-4 md:px-10'}`}
      >
        <CustomCodeBlock sec={sec} />
      </section>
    );
  }

  const img = sec.customImage ? upgradeImageUrl(sec.customImage) : '';
  const isCenter = sec.customLayout === 'center';

  return (
    <section
      id={sec.id}
      className={`py-24 px-4 md:px-10 max-w-7xl mx-auto`}
    >
      <div className={`flex gap-12 items-center ${isCenter ? 'flex-col text-center' : 'flex-col md:flex-row'}`}>
        {img && !isCenter && (
          <div className="md:w-1/2 flex-shrink-0">
            <ResponsiveImage
              src={img}
              alt={sec.customTitle || ''}
              className="w-full rounded-xl object-cover shadow-2xl"
              sizes="(max-width: 800px) 100vw, 50vw"
              breakpoints={[320, 480, 640, 900, 1200]}
            />
          </div>
        )}
        <div className={isCenter ? 'max-w-2xl' : 'flex-1'}>
          {sec.customLabel && (
            <p className="text-sm font-semibold tracking-[0.2em] uppercase text-accent mb-4">{sec.customLabel}</p>
          )}
          {sec.customTitle && (
            <h2 className="font-display text-4xl md:text-5xl mb-6">{sec.customTitle}</h2>
          )}
          {sec.customSubtitle && (
            <p className="text-lg text-dim mb-6">{sec.customSubtitle}</p>
          )}
          {sec.customBody && (
            <div
              className="text-dim leading-relaxed"
              dangerouslySetInnerHTML={{ __html: sec.customBody.replace(/\n/g, '<br>') }}
            />
          )}
        </div>
        {img && isCenter && (
          <ResponsiveImage
            src={img}
            alt={sec.customTitle || ''}
            className="w-full max-w-lg rounded-xl object-cover shadow-2xl"
            sizes="(max-width: 800px) 100vw, 50vw"
            breakpoints={[320, 480, 640, 900, 1200]}
          />
        )}
      </div>
    </section>
  );
};

const SectionClickTarget = ({ sectionId, label, children }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const openSection = () => navigate(`/section/${encodeURIComponent(sectionId)}`);
  const handleClick = event => {
    const target = event.target instanceof Element ? event.target : null;
    if (event.defaultPrevented || target?.closest('a, button, input, textarea, select, summary, [role="button"], [role="link"], .custom-code-host')) return;
    openSection();
  };
  const handleKeyDown = event => {
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    openSection();
  };

  return (
    <div
      className="section-click-target"
      role="group"
      tabIndex={0}
      aria-label={language === 'ar' ? `افتح قسم ${label}` : `Open section: ${label}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  );
};

// ---------- Main dynamic renderer ----------
export function getPageSections(d) {
  if (d.pageSections && d.pageSections.length) {
    return [...d.pageSections]
      .map((s, i) => ({ ...s, order: s.order ?? i }))
      .sort((a, b) => a.order - b.order);
  }
  const nav = d.navVisibility || {};
  return [
    { id: 'about',   type: 'about',   order: 0, enabled: nav.about !== false },
    { id: 'works',   type: 'works',   order: 1, enabled: true },
    { id: 'contact', type: 'contact', order: 2, enabled: true },
  ];
}

const renderConfiguredSection = (sec, settings) => {
  switch (sec.type) {
    case 'about':
      return <AboutSection sectionId={sec.id} />;
    case 'works':
      return <PortfolioGallery sectionId={sec.id} />;
    case 'contact':
      return <ContactSection sectionId={sec.id} />;
    case 'stats':
      return settings.showStats !== false && settings.stats?.length
        ? <StatsSection settings={settings} sec={sec} />
        : null;
    case 'custom':
      return <CustomSection sec={sec} />;
    default:
      return null;
  }
};

const hasSupportOptions = settings => (
  (Array.isArray(settings?.supportMethods) && settings.supportMethods.some(method => method?.enabled !== false && method?.label && method?.destination))
  || Boolean(settings?.supportArtistUrl)
);

const hasVisibleFaqs = settings => (
  settings?.faqEnabled !== false
  && Array.isArray(settings?.faqs)
  && settings.faqs.some(item => item?.visible !== false && (item.question || item.questionAr) && (item.answer || item.answerAr))
);

const PageSections = ({ onlySectionId }) => {
  const { settings } = useSiteSettings();
  const { content: siteContent } = useLanguage();
  if (!settings) return null;

  const sections = getPageSections(settings).filter(s => s.enabled !== false);
  if (onlySectionId) {
    const configuredSection = sections.find(section => section.id === onlySectionId);
    if (configuredSection) return renderConfiguredSection(configuredSection, settings);
    if (onlySectionId === 'art-shop') return <ArtShopSection />;
    if (onlySectionId === 'meetups') return <MeetupSection />;
    if (onlySectionId === 'faq') return hasVisibleFaqs(settings) ? <FaqSection settings={settings} /> : null;
    if (onlySectionId === 'support-artist') return hasSupportOptions(settings) ? <SupportArtistSection sectionId={onlySectionId} settings={settings} /> : null;
    return null;
  }

  let additionsRendered = false;
  let supportRendered = false;

  return (
    <>
      {sections.map((sec) => {
        const sectionContent = renderConfiguredSection(sec, settings);
        const newSections = sec.type === 'works' && !additionsRendered
          ? (
            <>
              <SectionClickTarget sectionId="art-shop" label={siteContent.navArt}><ArtShopSection /></SectionClickTarget>
              <SectionClickTarget sectionId="meetups" label={siteContent.navMeetups}><MeetupSection /></SectionClickTarget>
              {hasVisibleFaqs(settings) && <SectionClickTarget sectionId="faq" label={siteContent.faqTitle}><FaqSection settings={settings} /></SectionClickTarget>}
            </>
          )
          : null;
        const supportSection = sec.type === 'about' && !supportRendered && hasSupportOptions(settings)
          ? <SectionClickTarget sectionId="support-artist" label={siteContent.supportTitle}><SupportArtistSection sectionId="support-artist" settings={settings} /></SectionClickTarget>
          : null;
        if (newSections) additionsRendered = true;
        if (supportSection) supportRendered = true;
        return (
          <Fragment key={sec.id}>
            {sectionContent && (
              <SectionClickTarget
                sectionId={sec.id}
                label={sec.customTitle || sec.customLabel || ({
                  about: siteContent.navAbout,
                  works: siteContent.navWorks,
                  contact: siteContent.navContact,
                  stats: siteContent.navAbout,
                }[sec.type] || sec.id)}
              >
                {sectionContent}
              </SectionClickTarget>
            )}
            {newSections}
            {supportSection}
          </Fragment>
        );
      })}
      {!additionsRendered && (
        <>
          <SectionClickTarget sectionId="art-shop" label={siteContent.navArt}><ArtShopSection /></SectionClickTarget>
          <SectionClickTarget sectionId="meetups" label={siteContent.navMeetups}><MeetupSection /></SectionClickTarget>
          {hasVisibleFaqs(settings) && <SectionClickTarget sectionId="faq" label={siteContent.faqTitle}><FaqSection settings={settings} /></SectionClickTarget>}
        </>
      )}
      {!supportRendered && hasSupportOptions(settings) && (
        <SectionClickTarget sectionId="support-artist" label={siteContent.supportTitle}><SupportArtistSection sectionId="support-artist" settings={settings} /></SectionClickTarget>
      )}
    </>
  );
};

export default PageSections;
