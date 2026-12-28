import React, { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { SiteProvider } from './lib/SiteContext';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
const Admin = lazy(() => import('./pages/Admin'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails'));
import LoadingScreen from './components/LoadingScreen';
import { LanguageProvider } from './lib/LanguageContext';

const AppContent = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/project/:id" element={<Suspense fallback={<LoadingScreen />}><ProjectDetails /></Suspense>} />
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
