import { ReactNode, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { Navbar } from './Navbar';
import { CategoryBar } from './CategoryBar';
import { Footer } from './Footer';

import { t } from '@/i18n';
interface LayoutProps {
  children: ReactNode;
}

const AUTH_PAGES = ['/login', '/register'];

/** Le studio est une application à part : il porte sa propre coquille. */
const STUDIO_PATHS = ['/studio', '/dashboard'];

/** Pages autonomes, présentées comme un site à part : ni barre, ni rubriques. */
const STANDALONE_PATHS = ['/application'];

export const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();
  const isStudio = STUDIO_PATHS.some((path) => location.pathname.startsWith(path));
  const isAuth = AUTH_PAGES.includes(location.pathname);
  const isStandalone = STANDALONE_PATHS.includes(location.pathname);

  const navigate = useNavigate();
  const profileRequired = useAuthStore((state) => state.profileRequired);

  // Profil SynerZam à compléter (compte Google tout juste relié, inscription
  // interrompue) : on y revient, où que l'on aille, jusqu'à ce qu'il le soit.
  useEffect(() => {
    if (profileRequired && location.pathname !== '/register') navigate('/register', { replace: true });
  }, [profileRequired, location.pathname, navigate]);

  // Remonter en haut à chaque page, sans défilement animé qui ferait traîner
  // la navigation.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  // Ni barre publique, ni rubriques, ni pied de page dans le studio et les
  // pages autonomes : elles portent leur propre coquille.
  if (isStudio || isStandalone) return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {t('Aller au contenu')}
      </a>
      <Navbar />
      {!isAuth && <CategoryBar />}
      {/* Clé sur le chemin : chaque page entre par un léger fondu */}
      <main id="contenu" key={location.pathname} className="flex-1 animate-page-in">
        {children}
      </main>
      {/* Le pied de page ne figure que sur l'accueil */}
      {location.pathname === '/' && <Footer />}
    </div>
  );
};
