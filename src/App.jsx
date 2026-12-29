import React, { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { SiteProvider } from './lib/SiteContext';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
const Admin = lazy(() => import('./pages/Admin'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails'));
const ArtworkDetailsPage = lazy(() => import('./pages/ItemDetails').then(module => ({ default: module.ArtworkDetailsPage })));
const MeetupDetailsPage = lazy(() => import('./pages/ItemDetails').then(module => ({ default: module.MeetupDetailsPage })));
const SectionDetailsPage = lazy(() => import('./pages/SectionDetails'));
const BlogIndexPage = lazy(() => import('./pages/BlogPages').then(module => ({ default: module.BlogIndexPage })));
const BlogPostPage = lazy(() => import('./pages/BlogPages').then(module => ({ default: module.BlogPostPage })));
import LoadingScreen from './components/LoadingScreen';
import { LanguageProvider } from './lib/LanguageContext';

const AppContent = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/ar" element={<Home forceLanguage="ar" />} />
      <Route path="/ar/" element={<Home forceLanguage="ar" />} />
      <Route path="/work/:slug" element={<Suspense fallback={<LoadingScreen />}><ProjectDetails /></Suspense>} />
      <Route path="/work/:slug/" element={<Suspense fallback={<LoadingScreen />}><ProjectDetails /></Suspense>} />
      <Route path="/project/:id" element={<Suspense fallback={<LoadingScreen />}><ProjectDetails /></Suspense>} />
      <Route path="/artwork/:id" element={<Suspense fallback={<LoadingScreen />}><ArtworkDetailsPage /></Suspense>} />
      <Route path="/meetup/:id" element={<Suspense fallback={<LoadingScreen />}><MeetupDetailsPage /></Suspense>} />
      <Route path="/section/:sectionId" element={<Suspense fallback={<LoadingScreen />}><SectionDetailsPage /></Suspense>} />
      <Route path="/blog" element={<Suspense fallback={<LoadingScreen />}><BlogIndexPage /></Suspense>} />
      <Route path="/blog/:slug" element={<Suspense fallback={<LoadingScreen />}><BlogPostPage /></Suspense>} />
      <Route path="/admin" element={<Suspense fallback={<LoadingScreen />}><Admin /></Suspense>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <LanguageProvider>
      <SiteProvider>
        <AppContent />
      </SiteProvider>
    </LanguageProvider>
  );
}

export default App;
