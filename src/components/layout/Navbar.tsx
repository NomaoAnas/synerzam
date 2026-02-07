import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { FeedbackModal } from '@/components/modals/FeedbackModal';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  GraduationCap,
  BookOpen,
  FileEdit,
  ClipboardList,
  Mail,
  LogIn,
  UserPlus,
  Menu,
  X,
  User,
  LogOut,
  MessageSquare,
  MessageSquareHeart,
  LayoutDashboard,
  Settings as SettingsIcon,
} from 'lucide-react';

const navLinks = [
  { to: '/', label: 'Accueil', icon: GraduationCap },
  { to: '/courses', label: 'Cours', icon: BookOpen },
  { to: '/exercises', label: 'Exercices', icon: FileEdit },
  { to: '/tests', label: 'Tests', icon: ClipboardList },
  { to: '/contact', label: 'Contact', icon: Mail },
];

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Navbar fixed */}
      <nav className="fixed top-0 left-0 z-50 w-full border-b border-purple-200 bg-white/90 backdrop-blur-md">
        <div className="container mx-auto px-4">
          <div className="flex h-20 items-center justify-between">

            {/* Logo */}
            <Link to="/" className="flex items-center group ">
              <img
                src="/logo.png"
                alt="S Logo"
                className="h-12 w-10 object-contain transition-transform group-hover:scale-110"
              />
              <span className="font-display text-xl font-bold text-purple-600">
                abaNet
              </span>
            </Link>

            {/* Desktop Navigation - Centré */}
            <div className="hidden md:flex flex-1 justify-center gap-2">
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                      isActive(link.to)
                        ? 'text-purple-700'
                        : 'text-black hover:text-purple-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {link.label}
                  </Link>
                );
              })}
            </div>

            {/* Feedback Button */}
            <Button
              onClick={() => setFeedbackOpen(true)}
              variant="outline"
              className="hidden md:flex items-center gap-2 rounded-full border-violet-300 text-violet-700 hover:bg-violet-50 mr-2"
            >
              <MessageSquareHeart className="h-4 w-4" />
              <span className="hidden lg:inline">Donner votre avis</span>
            </Button>

            {/* Auth Section */}
            <div className="hidden md:flex items-center gap-2">
              {isAuthenticated && user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      className="flex items-center gap-2 px-4 py-2 rounded-[50px] border-purple-700 text-purple-700 hover:bg-purple-100"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user.avatar} alt={user.firstName} />
                        <AvatarFallback className="bg-purple-100 text-purple-700 text-xs">
                          {user.firstName[0]}{user.lastName[0]}
                        </AvatarFallback>
                      </Avatar>
                      {user.firstName} {user.lastName}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="px-2 py-1.5">
                      <p className="text-sm font-medium">{user.firstName} {user.lastName}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                      <p className="text-xs text-muted-foreground capitalize mt-1">
                        {user.role === 'teacher' ? 'Enseignant' : user.role === 'student' ? 'Étudiant' : 'Élève'}
                      </p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard" className="flex items-center gap-2 text-purple-700 hover:text-purple-900">
                        <LayoutDashboard className="h-4 w-4" />
                        Tableau de bord
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to={`/profile/${user.id}`} className="flex items-center gap-2 text-purple-700 hover:text-purple-900">
                        <User className="h-4 w-4" />
                        Mon profil
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/messages" className="flex items-center gap-2 text-purple-700 hover:text-purple-900">
                        <MessageSquare className="h-4 w-4" />
                        Messages
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/settings" className="flex items-center gap-2 text-purple-700 hover:text-purple-900">
                        <SettingsIcon className="h-4 w-4" />
                        Paramètres
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout} className="text-destructive cursor-pointer">
                      <LogOut className="h-4 w-4 mr-2" />
                      Déconnexion
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <>
                  <Button
                    asChild
                    variant="outline"
                    className="rounded-[50px] border-purple-700 text-purple-700 hover:bg-purple-100"
                  >
                    <Link to="/login" className="flex items-center gap-2">
                      <LogIn className="h-4 w-4" />
                      Connexion
                    </Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-[50px] bg-purple-700 text-white hover:bg-purple-800"
                  >
                    <Link to="/register" className="flex items-center gap-2">
                      <UserPlus className="h-4 w-4" />
                      Inscription
                    </Link>
                  </Button>
                </>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-purple-100 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-purple-200 bg-white md:hidden animate-fade-in">
            <div className="container mx-auto px-4 py-4 space-y-2">
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-full px-4 py-3 text-sm font-medium ${
                      isActive(link.to)
                        ? 'text-purple-700'
                        : 'text-black hover:text-purple-700'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {link.label}
                  </Link>
                );
              })}
              <div className="border-t border-purple-200 pt-4 mt-4 space-y-2">
                {isAuthenticated && user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 rounded-full px-4 py-3 text-sm font-medium text-purple-700 hover:text-purple-900"
                    >
                      <LayoutDashboard className="h-5 w-5" />
                      Tableau de bord
                    </Link>
                    <Link
                      to={`/profile/${user.id}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 rounded-full px-4 py-3 text-sm font-medium text-purple-700 hover:text-purple-900"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user.avatar} alt={user.firstName} />
                        <AvatarFallback className="bg-purple-100 text-purple-700 text-xs">
                          {user.firstName[0]}{user.lastName[0]}
                        </AvatarFallback>
                      </Avatar>
                      Mon profil
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-full px-4 py-3 text-sm font-medium text-destructive hover:bg-destructive/10"
                    >
                      <LogOut className="h-5 w-5" />
                      Déconnexion
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 rounded-full px-4 py-3 text-sm font-medium text-purple-700 hover:text-purple-900"
                    >
                      <LogIn className="h-5 w-5" />
                      Connexion
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 rounded-full px-4 py-3 text-white bg-purple-700 hover:bg-purple-800"
                    >
                      <UserPlus className="h-5 w-5" />
                      Inscription
                    </Link>
                  </>
                )}

                {/* Mobile Feedback Button */}
                <button
                  onClick={() => {
                    setFeedbackOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-3 rounded-full px-4 py-3 text-sm font-medium text-violet-700 hover:text-violet-900 border border-violet-300"
                >
                  <MessageSquareHeart className="h-5 w-5" />
                  Donner votre avis
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Spacer pour éviter que le contenu soit caché derrière la navbar */}
      <div className="h-16"></div>

      {/* Feedback Modal */}
      <FeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </>
  );
};
