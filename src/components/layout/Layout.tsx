import { ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { CategoryBar } from './CategoryBar';
import { Footer } from './Footer';

interface LayoutProps {
  children: ReactNode;
}

const AUTH_PAGES = ['/login', '/register'];

export const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');
  const isAuth = AUTH_PAGES.includes(location.pathname);

  // Remonter en haut à chaque page, sans défilement animé qui ferait traîner
  // la navigation.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Aller au contenu
      </a>
      <Navbar />
      {!isDashboard && !isAuth && <CategoryBar />}
      {/* Clé sur le chemin : chaque page entre par un léger fondu */}
      <main id="contenu" key={location.pathname} className="flex-1 animate-page-in">
        {children}
      </main>
      {/* Le pied de page ne figure que sur l'accueil */}
      {location.pathname === '/' && <Footer />}
    </div>
  );
};
