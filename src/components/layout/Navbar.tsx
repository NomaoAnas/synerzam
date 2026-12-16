import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Palette,
  Search,
  Settings as SettingsIcon,
  Smartphone,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { initials } from '@/lib/content';
import { libraryPath, LIBRARY_PATH } from '@/lib/library';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
/** Sections, reprises dans le menu mobile (sur grand écran, elles sont dans la barre des rubriques). */
const SECTIONS = [
  { to: '/', get label() { return t('Accueil'); } },
  { to: LIBRARY_PATH, get label() { return t('Bibliothèque'); } },
  { to: '/explore', get label() { return t('Explorer'); } },
];

/** Libellés des rôles ; les comptes créés avant correction portent encore les valeurs françaises. */
const ROLE_LABELS: Record<string, string> = {
  teacher: 'Enseignant',
  student: 'Étudiant',
  pupil: 'Élève',
  enseignant: 'Enseignant',
  etudiant: 'Étudiant',
  eleve: 'Élève',
};

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  // Pas de bordure : une ombre légère n'apparaît qu'une fois la page défilée,
  // quand le contenu commence à passer sous la barre.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (path: string) => (path === '/' ? location.pathname === '/' : location.pathname.startsWith(path));

  /** Toute recherche mène à la bibliothèque : elle cherche dans le fonds entier. */
  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(libraryPath({ search: query.trim() }));
  };

  return (
    <header className={cn('sticky top-0 z-50 bg-background transition-shadow duration-200', scrolled && 'shadow-warm-md')}>
      <div className="page-container flex h-16 items-center gap-4 lg:gap-8">
        <Logo />

        {/*
          La recherche est le geste central d'un fonds documentaire : elle
          occupe le centre de la barre, large, et mène à la bibliothèque.
        */}
        <form
          onSubmit={submitSearch}
          role="search"
          className="mx-auto hidden h-10 w-full max-w-2xl flex-1 items-stretch rounded-full border border-transparent bg-surface transition-colors focus-within:border-primary focus-within:bg-card md:flex"
        >
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('Rechercher un cours, un sujet, un ouvrage, un auteur…')}
            aria-label={t('Rechercher un document')}
            className="min-w-0 flex-1 bg-transparent pl-5 pr-4 text-sm outline-none placeholder:text-muted-foreground"
          />

          <button
            type="submit"
            aria-label={t('Lancer la recherche')}
            className="m-1 grid w-9 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Search className="h-4 w-4" aria-hidden />
          </button>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link
            to={libraryPath()}
            aria-label={t('Rechercher')}
            className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
          >
            <Search className="h-[1.15rem] w-[1.15rem]" aria-hidden />
          </Link>

          <Button asChild variant="outline" size="sm" className="mr-1 hidden h-9 rounded-full px-3.5 lg:inline-flex">
            <Link to="/application">
              <Smartphone className="h-4 w-4" aria-hidden />
              <span className="xl:hidden">{t('Application')}</span>
              <span className="hidden xl:inline">{t('Télécharger l’application')}</span>
            </Link>
          </Button>

          <LanguageToggle className="hidden sm:inline-flex" />

          {/* Réglages d'affichage : ouverts à tous, connecté ou non */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={t('Apparence du site')} className="hidden sm:inline-flex">
                <Palette className="h-[1.15rem] w-[1.15rem]" aria-hidden />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64">
              <p className="text-sm font-semibold">{t('Apparence')}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t('Ces réglages ne valent que sur cet appareil.')}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm">{t('Thème')}</span>
                <ThemeToggle />
              </div>
            </PopoverContent>
          </Popover>

          {isAuthenticated && user ? (
            <>
              <Button asChild size="sm" className="ml-1 hidden h-9 rounded-full px-4 sm:inline-flex">
                <Link to="/studio?action=publish">
                  <Upload className="h-4 w-4" aria-hidden />
                  {t('Publier')}
                </Link>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="ml-1 rounded-full transition-opacity hover:opacity-85" aria-label={t('Menu du compte')}>
                    <Avatar className="h-9 w-9 border border-border">
                      <AvatarImage src={user.avatar} alt="" />
                      <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
                        {initials(`${user.firstName} ${user.lastName}`)}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="font-normal">
                    <p className="text-sm font-semibold">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{t(ROLE_LABELS[user.role] ?? user.role)}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/studio">
                      <LayoutDashboard className="h-4 w-4" aria-hidden />
                      {t('Studio')}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={`/profile/${user.id}`}>
                      <UserIcon className="h-4 w-4" aria-hidden />
                      {t('Mon profil public')}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/settings">
                      <SettingsIcon className="h-4 w-4" aria-hidden />
                      {t('Paramètres')}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4" aria-hidden />
                    {t('Déconnexion')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="ml-1 hidden items-center gap-1 sm:flex">
              <Button asChild variant="ghost" size="sm" className="h-9">
                <Link to="/login">{t('Connexion')}</Link>
              </Button>
              <Button asChild size="sm" className="h-9 rounded-full px-4">
                <Link to="/register">{t('Créer un compte')}</Link>
              </Button>
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t('Fermer le menu') : t('Ouvrir le menu')}
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-fade-in bg-background shadow-warm-md md:hidden">
          <nav className="page-container flex flex-col py-3" aria-label={t('Navigation mobile')}>
            {SECTIONS.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  'rounded-md px-3 py-3 text-sm font-medium transition-colors',
                  isActive(to) ? 'bg-accent text-accent-foreground' : 'text-foreground hover:bg-muted',
                )}
              >
                {label}
              </Link>
            ))}

            <Link
              to="/application"
              className="mt-2 flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold text-primary hover:bg-muted"
            >
              <Smartphone className="h-[1.15rem] w-[1.15rem]" aria-hidden />
              {t('Télécharger l’application')}
            </Link>

            <div className="mt-2 space-y-4 border-t border-border pt-4">
              <div className="flex items-center justify-between px-3">
                <span className="text-sm text-muted-foreground">{t('Thème')}</span>
                <ThemeToggle />
              </div>
              <div className="flex items-center justify-between px-3">
                <span className="text-sm text-muted-foreground">{t('Langue')}</span>
                <LanguageToggle withLabel />
              </div>
            </div>

            {isAuthenticated && user ? (
              <div className="mt-4 space-y-1 border-t border-border pt-4">
                <Button asChild className="w-full">
                  <Link to="/studio?action=publish">
                    <Upload className="h-4 w-4" aria-hidden />
                    {t('Publier un document')}
                  </Link>
                </Button>
                <Link to="/studio" className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-muted">
                  <LayoutDashboard className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  {t('Studio')}
                </Link>
                <Link
                  to={`/profile/${user.id}`}
                  className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-muted"
                >
                  <UserIcon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  {t('Mon profil public')}
                </Link>
                <Link to="/settings" className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-muted">
                  <SettingsIcon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  {t('Paramètres')}
                </Link>
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-sm text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  {t('Déconnexion')}
                </button>
              </div>
            ) : (
              <div className="mt-4 grid gap-2 border-t border-border pt-4">
                <Button asChild variant="outline">
                  <Link to="/login">
                    <LogIn className="h-4 w-4" aria-hidden />
                    {t('Connexion')}
                  </Link>
                </Button>
                <Button asChild>
                  <Link to="/register">{t('Créer un compte')}</Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
