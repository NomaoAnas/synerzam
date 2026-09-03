import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  FileEdit,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings as SettingsIcon,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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

const NAV_LINKS = [
  { to: '/courses', label: 'Cours', icon: BookOpen },
  { to: '/exercises', label: 'Exercices', icon: FileEdit },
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
  const searchRef = useRef<HTMLInputElement>(null);

  // Le champ reflète l'URL quand on arrive sur la page de résultats
  useEffect(() => {
    if (location.pathname === '/search') setQuery(searchParams.get('q') ?? '');
  }, [location.pathname, searchParams]);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  // Ctrl/⌘ + K place le curseur dans la recherche
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isActive = (path: string) => location.pathname.startsWith(path);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    if (term) navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="page-container flex h-16 items-center gap-4">
        <Logo />

        {/* Navigation : soulignement d'accent plutôt qu'une pastille */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
          {NAV_LINKS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              aria-current={isActive(to) ? 'page' : undefined}
              className={cn(
                'relative px-3 py-2 text-sm font-medium transition-colors',
                'after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:origin-left after:scale-x-0 after:bg-primary after:transition-transform',
                isActive(to)
                  ? 'text-foreground after:scale-x-100'
                  : 'text-muted-foreground hover:text-foreground hover:after:scale-x-100',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Recherche : c'est le geste principal du site, elle reste visible */}
        <form onSubmit={submitSearch} className="ml-auto hidden max-w-xs flex-1 lg:block" role="search">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un document…"
              aria-label="Rechercher un document"
              className="h-9 bg-surface pl-9 pr-12"
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground xl:block">
              Ctrl K
            </kbd>
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <Link
            to="/search"
            aria-label="Rechercher"
            className="grid h-10 w-10 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
          >
            <Search className="h-[1.15rem] w-[1.15rem]" aria-hidden />
          </Link>

          <ThemeToggle className="hidden sm:inline-flex" />

          {isAuthenticated && user ? (
            <>
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/dashboard?action=publish">
                  <Plus className="h-4 w-4" aria-hidden />
                  Publier
                </Link>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="ml-0.5 rounded-full transition-opacity hover:opacity-85"
                    aria-label="Menu du compte"
                  >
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
            <div className="hidden items-center gap-2 sm:flex">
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

      {/* Menu mobile */}
      {mobileOpen && (
        <div className="animate-fade-in border-t border-border bg-background md:hidden">
          <nav className="page-container flex flex-col py-3" aria-label="Navigation mobile">
            {NAV_LINKS.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors',
                  isActive(to) ? 'bg-accent text-accent-foreground' : 'text-foreground hover:bg-accent',
                )}
              >
                <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                {label}
              </Link>
            ))}

            <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
              <span className="text-sm text-muted-foreground">Apparence</span>
              <ThemeToggle />
            </div>

            {isAuthenticated && user ? (
              <div className="mt-2 space-y-1 border-t border-border pt-3">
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
              <div className="mt-2 grid gap-2 border-t border-border pt-3">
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
