import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { SiteProvider, useSiteSettings } from './lib/SiteContext';
import Home from './pages/Home';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';
import ProjectDetails from './pages/ProjectDetails';
import LoadingScreen from './components/LoadingScreen';
import { LanguageProvider } from './lib/LanguageContext';

// Inner component to consume useSiteSettings context
const AppContent = () => {
  const { loading } = useSiteSettings();

  if (loading) return <LoadingScreen />;

  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/project/:id" element={<ProjectDetails />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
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
