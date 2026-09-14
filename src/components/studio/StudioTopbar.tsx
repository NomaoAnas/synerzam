import { Link } from 'react-router-dom';
import { ExternalLink, LogOut, Menu, Palette, Plus, Settings as SettingsIcon, User as UserIcon } from 'lucide-react';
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
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { AccentPicker } from '@/components/common/AccentPicker';
import { initials } from '@/lib/content';

interface StudioTopbarProps {
  title: string;
  subtitle?: string;
  /** Libellé du bouton de publication : il suit la section ouverte. */
  publishLabel: string;
  onPublish: () => void;
  onOpenMenu: () => void;
}

/** En-tête du studio : titre de la section, publication, apparence et compte. */
export const StudioTopbar = ({ title, subtitle, publishLabel, onPublish, onOpenMenu }: StudioTopbarProps) => {
  const { user, logout } = useAuthStore();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-10">
        <Button variant="ghost" size="icon" className="-ml-1 lg:hidden" onClick={onOpenMenu} aria-label="Ouvrir le menu">
          <Menu className="h-5 w-5" aria-hidden />
        </Button>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold leading-tight md:text-xl">{title}</h1>
          {subtitle && <p className="hidden truncate text-xs text-muted-foreground sm:block">{subtitle}</p>}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Apparence" className="hidden sm:inline-flex">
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
              <div className="mt-4">
                <span className="text-sm">Couleur du site</span>
                <AccentPicker className="mt-2.5" />
              </div>
            </PopoverContent>
          </Popover>

          <Button onClick={onPublish} className="h-9 rounded-full px-3 sm:px-4">
            <Plus className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{publishLabel}</span>
            <span className="sr-only sm:hidden">{publishLabel}</span>
          </Button>

          {user && (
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
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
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
                <DropdownMenuItem asChild>
                  <Link to="/">
                    <ExternalLink className="h-4 w-4" aria-hidden />
                    Voir le site
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                  <LogOut className="h-4 w-4" aria-hidden />
                  Déconnexion
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
};
