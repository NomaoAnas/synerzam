import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookLock,
  Gem,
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
import { initials } from '@/lib/content';
import { cn } from '@/lib/utils';

/** Sections, reprises dans le menu mobile (sur grand écran, elles sont dans la barre des rubriques). */
const SECTIONS = [
  { to: '/', label: 'Accueil' },
  { to: '/courses', label: 'Cours' },
  { to: '/exercises', label: 'Exercices' },
  { to: '/exams', label: 'Sujets' },
  { to: '/ouvrages', label: 'Ouvrages' },
];

/** Le champ de recherche se cadre sur une famille de documents. */
const SCOPES = [
  { value: '', label: 'Tout', path: '/search' },
  { value: 'courses', label: 'Cours', path: '/courses' },
  { value: 'exercises', label: 'Exercices', path: '/exercises' },
  { value: 'exams', label: 'Sujets', path: '/exams' },
  { value: 'books', label: 'Ouvrages', path: '/ouvrages' },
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
  const [scope, setScope] = useState('');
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

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    const target = SCOPES.find((entry) => entry.value === scope) ?? SCOPES[0];
    navigate(term ? `${target.path}?q=${encodeURIComponent(term)}` : target.path);
  };

  return (
    <header className={cn('sticky top-0 z-50 bg-background transition-shadow duration-200', scrolled && 'shadow-warm-md')}>
      <div className="page-container flex h-16 items-center gap-4 lg:gap-8">
        <Logo />

        {/*
          La recherche est le geste central d'un fonds documentaire : elle
          occupe le centre de la barre, large, cadrée sur une famille de
          documents.
        */}
        <form
          onSubmit={submitSearch}
          role="search"
          className="mx-auto hidden h-10 w-full max-w-2xl flex-1 items-stretch rounded-full border border-transparent bg-surface transition-colors focus-within:border-primary focus-within:bg-card md:flex"
        >
          <label className="sr-only" htmlFor="nav-scope">
            Chercher dans
          </label>
          <select
            id="nav-scope"
            value={scope}
            onChange={(event) => setScope(event.target.value)}
            className="cursor-pointer rounded-l-full border-r border-border bg-transparent pl-4 pr-2 text-sm font-medium text-muted-foreground outline-none"
          >
            {SCOPES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher un cours, un exercice, un auteur…"
            aria-label="Rechercher un document"
            className="min-w-0 flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
          />

          <button
            type="submit"
            aria-label="Lancer la recherche"
            className="m-1 grid w-9 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Search className="h-4 w-4" aria-hidden />
          </button>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link
            to="/search"
            aria-label="Rechercher"
            className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
          >
            <Search className="h-[1.15rem] w-[1.15rem]" aria-hidden />
          </Link>

          <Button asChild variant="outline" size="sm" className="mr-1 hidden h-9 rounded-full px-3.5 lg:inline-flex">
            <Link to="/application">
              <Smartphone className="h-4 w-4" aria-hidden />
              <span className="xl:hidden">Application</span>
              <span className="hidden xl:inline">Télécharger l’application</span>
            </Link>
          </Button>

          {/* Réglages d'affichage : ouverts à tous, connecté ou non */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Apparence du site" className="hidden sm:inline-flex">
                <Palette className="h-[1.15rem] w-[1.15rem]" aria-hidden />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64">
              <p className="text-sm font-semibold">Apparence</p>
              <p className="mt-1 text-xs text-muted-foreground">Ces réglages ne valent que sur cet appareil.</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm">Thème</span>
                <ThemeToggle />
              </div>
            </PopoverContent>
          </Popover>

          {isAuthenticated && user ? (
            <>
              <Button asChild size="sm" className="ml-1 hidden h-9 rounded-full px-4 sm:inline-flex">
                <Link to="/studio?action=publish">
                  <Upload className="h-4 w-4" aria-hidden />
                  Publier
                </Link>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="ml-1 rounded-full transition-opacity hover:opacity-85" aria-label="Menu du compte">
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
                    <p className="mt-1 text-xs text-muted-foreground">{ROLE_LABELS[user.role] ?? user.role}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/studio">
                      <LayoutDashboard className="h-4 w-4" aria-hidden />
                      Studio
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/studio?section=library">
                      <BookLock className="h-4 w-4" aria-hidden />
                      Ma bibliothèque
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/abonnement">
                      <Gem className="h-4 w-4" aria-hidden />
                      Mon offre
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={`/profile/${user.id}`}>
                      <UserIcon className="h-4 w-4" aria-hidden />
                      Mon profil public
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/settings">
                      <SettingsIcon className="h-4 w-4" aria-hidden />
                      Paramètres
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4" aria-hidden />
                    Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="ml-1 hidden items-center gap-1 sm:flex">
              <Button asChild variant="ghost" size="sm" className="h-9">
                <Link to="/login">Connexion</Link>
              </Button>
              <Button asChild size="sm" className="h-9 rounded-full px-4">
                <Link to="/register">Créer un compte</Link>
              </Button>
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-fade-in bg-background shadow-warm-md md:hidden">
          <nav className="page-container flex flex-col py-3" aria-label="Navigation mobile">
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
              Télécharger l’application
            </Link>

            <div className="mt-2 space-y-4 border-t border-border pt-4">
              <div className="flex items-center justify-between px-3">
                <span className="text-sm text-muted-foreground">Thème</span>
                <ThemeToggle />
              </div>
            </div>

            {isAuthenticated && user ? (
              <div className="mt-4 space-y-1 border-t border-border pt-4">
                <Button asChild className="w-full">
                  <Link to="/studio?action=publish">
                    <Upload className="h-4 w-4" aria-hidden />
                    Publier un document
                  </Link>
                </Button>
                <Link to="/studio" className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-muted">
                  <LayoutDashboard className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  Studio
                </Link>
                <Link
                  to="/studio?section=library"
                  className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-muted"
                >
                  <BookLock className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  Ma bibliothèque
                </Link>
                <Link to="/abonnement" className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-muted">
                  <Gem className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  Mon offre
                </Link>
                <Link
                  to={`/profile/${user.id}`}
                  className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-muted"
                >
                  <UserIcon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  Mon profil public
                </Link>
                <Link to="/settings" className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-muted">
                  <SettingsIcon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  Paramètres
                </Link>
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-sm text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  Déconnexion
                </button>
              </div>
            ) : (
              <div className="mt-4 grid gap-2 border-t border-border pt-4">
                <Button asChild variant="outline">
                  <Link to="/login">
                    <LogIn className="h-4 w-4" aria-hidden />
                    Connexion
                  </Link>
                </Button>
                <Button asChild>
                  <Link to="/register">Créer un compte</Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
