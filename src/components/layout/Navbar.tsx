import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Palette,
  Plus,
  Search,
  Settings as SettingsIcon,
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
import { AccentPicker } from '@/components/common/AccentPicker';
import { initials } from '@/lib/content';
import { cn } from '@/lib/utils';

const SECTIONS = [
  { to: '/courses', label: 'Cours' },
  { to: '/exercises', label: 'Exercices' },
];

/** Le champ de recherche est cadré sur une famille de documents. */
const SCOPES = [
  { value: '', label: 'Tout', path: '/search' },
  { value: 'courses', label: 'Cours', path: '/courses' },
  { value: 'exercises', label: 'Exercices', path: '/exercises' },
];

const ROLE_LABELS: Record<string, string> = {
  teacher: 'Enseignant',
  student: 'Étudiant',
  pupil: 'Élève',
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

  // Pas de bordure : une ombre légère n'apparaît qu'une fois la page défilée,
  // quand le contenu commence à passer sous la barre.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const isActive = (path: string) => location.pathname.startsWith(path);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    const target = SCOPES.find((entry) => entry.value === scope) ?? SCOPES[0];
    navigate(term ? `${target.path}?q=${encodeURIComponent(term)}` : target.path);
  };

  return (
    <header className="sticky top-0 z-50 bg-background">
      <div className={cn('transition-shadow duration-200', scrolled && 'shadow-warm-md')}>
        <div className="page-container flex h-16 items-center gap-3 sm:gap-5">
          <Logo />

          <nav className="hidden items-center gap-5 md:flex" aria-label="Navigation principale">
            {SECTIONS.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                aria-current={isActive(to) ? 'page' : undefined}
                className={cn(
                  'text-sm font-medium transition-colors',
                  isActive(to)
                    ? 'text-foreground underline decoration-primary decoration-2 underline-offset-[6px]'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </Link>
            ))}
          </nav>

          {/*
            La recherche est le geste central d'un fonds documentaire : elle
            occupe la barre, cadrée sur une famille de documents, plutôt que de
            se réduire à une icône.
          */}
          <form
            onSubmit={submitSearch}
            role="search"
            className="ml-auto hidden max-w-md flex-1 items-stretch rounded-md border border-input bg-card transition-colors focus-within:border-primary lg:flex"
          >
            <label className="sr-only" htmlFor="nav-scope">
              Chercher dans
            </label>
            <select
              id="nav-scope"
              value={scope}
              onChange={(event) => setScope(event.target.value)}
              className="cursor-pointer rounded-l-md border-r border-border bg-surface px-3 text-xs font-medium text-muted-foreground outline-none"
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
              placeholder="Chercher un document…"
              aria-label="Chercher un document"
              className="h-9 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
            />

            <button
              type="submit"
              aria-label="Lancer la recherche"
              className="grid w-10 place-items-center rounded-r-md border-l border-border bg-surface text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <Search className="h-4 w-4" aria-hidden />
            </button>
          </form>

          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <Link
              to="/search"
              aria-label="Rechercher"
              className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
            >
              <Search className="h-[1.15rem] w-[1.15rem]" aria-hidden />
            </Link>

            {/* Réglages d'affichage : ouverts à tous, connecté ou non */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Apparence du site" className="hidden sm:inline-flex">
                  <Palette className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-64">
                <p className="text-sm font-semibold">Apparence</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ces réglages ne valent que sur cet appareil.
                </p>

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm">Thème</span>
                  <ThemeToggle />
                </div>

                <div className="mt-4">
                  <span className="text-sm">Couleur du site</span>
                  <AccentPicker className="mt-2.5" />
                </div>
              </PopoverContent>
            </Popover>

            {isAuthenticated && user ? (
              <>
                <Button asChild size="sm" className="ml-1 hidden sm:inline-flex">
                  <Link to="/dashboard?action=publish">
                    <Plus className="h-4 w-4" aria-hidden />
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
                      <Link to="/dashboard">
                        <LayoutDashboard className="h-4 w-4" aria-hidden />
                        Tableau de bord
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={`/profile/${user.id}`}>
                        <UserIcon className="h-4 w-4" aria-hidden />
                        Mon profil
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
              <div className="ml-1 hidden items-center gap-2 sm:flex">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Connexion</Link>
                </Button>
                <Button asChild size="sm">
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
                  isActive(to) ? 'bg-accent text-accent-foreground' : 'text-foreground hover:bg-accent',
                )}
              >
                {label}
              </Link>
            ))}

            <div className="mt-2 space-y-4 border-t border-border pt-4">
              <div className="flex items-center justify-between px-3">
                <span className="text-sm text-muted-foreground">Thème</span>
                <ThemeToggle />
              </div>
              <div className="px-3">
                <span className="text-sm text-muted-foreground">Couleur du site</span>
                <AccentPicker className="mt-2.5" />
              </div>
            </div>

            {isAuthenticated && user ? (
              <div className="mt-4 space-y-1 border-t border-border pt-4">
                <Button asChild className="w-full">
                  <Link to="/dashboard?action=publish">
                    <Plus className="h-4 w-4" aria-hidden />
                    Publier un document
                  </Link>
                </Button>
                <Link to="/dashboard" className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-accent">
                  <LayoutDashboard className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  Tableau de bord
                </Link>
                <Link
                  to={`/profile/${user.id}`}
                  className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-accent"
                >
                  <UserIcon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                  Mon profil
                </Link>
                <Link to="/settings" className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-accent">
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
