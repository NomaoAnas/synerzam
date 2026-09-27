import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Smartphone, Upload, UserPlus } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { DISCIPLINES } from '@/lib/content';
import { libraryPath } from '@/lib/library';
import type { Course } from '@/types';
import { cn } from '@/lib/utils';

interface HeroSectionProps {
  /** Cours publics : classent les matières populaires. */
  courses?: Course[];
  /** Exercices et sujets publics : comptent aussi dans les matières. */
  exercises?: { discipline: string }[];
}

/** Soulignement tracé à la main, sous le mot mis en avant. */
const HandUnderline = () => (
  <svg
    aria-hidden
    viewBox="0 0 220 18"
    preserveAspectRatio="none"
    className="absolute -bottom-2 left-0 h-3 w-full text-primary md:-bottom-3 md:h-4"
  >
    <path
      d="M3 12 C 40 5, 90 4, 130 7 S 196 13, 217 6"
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
      className="animate-draw-line"
      pathLength={1}
    />
  </svg>
);

export const HeroSection = ({ courses = [], exercises = [] }: HeroSectionProps) => {
  const [term, setTerm] = useState('');
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(libraryPath({ search: term.trim() }));
  };

  // Les quatre matières les mieux fournies, cours et exercices compris.
  const disciplines = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { discipline } of [...courses, ...exercises]) counts.set(discipline, (counts.get(discipline) ?? 0) + 1);
    return DISCIPLINES.filter((d) => d.value !== 'autre')
      .map((d) => ({ ...d, count: counts.get(d.value) ?? 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [courses, exercises]);

  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      {/* Halo bordeaux très léger derrière l'illustration. */}
      <div
        aria-hidden
        className="absolute -right-40 top-10 -z-10 h-[34rem] w-[34rem] rounded-full bg-primary/[0.07] blur-3xl"
      />

      <div className="page-container grid items-center gap-12 py-12 md:py-20 lg:grid-cols-12">
        <div className="animate-fade-in lg:col-span-6">
          {/* La promesse de SynerZam : la synergie, et l'examen réussi au bout. */}
          <h1 className="max-w-xl text-[2.6rem] font-bold leading-[1.02] tracking-tight md:text-[4.1rem] md:leading-[0.98]">
            La réussite se construit{' '}
            <span className="relative inline-block whitespace-nowrap text-primary">
              ensemble.
              <HandUnderline />
            </span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground md:text-xl">
            Le cours qui vous a sauvé la veille d’un examen, quelqu’un l’a partagé. À votre tour.
          </p>

          <form onSubmit={submit} className="mt-8 max-w-xl" role="search">
            <div className="group/search flex items-center rounded-full border-2 border-border bg-card p-1.5 shadow-warm-md transition-colors duration-300 focus-within:border-primary">
              <Search
                className="ml-3 h-5 w-5 shrink-0 text-muted-foreground transition-colors group-focus-within/search:text-primary"
                aria-hidden
              />
              <input
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Suites numériques, cinématique, conjugaison…"
                aria-label="Chercher un document"
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                aria-label="Rechercher"
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_10px_24px_-10px_hsl(var(--primary)/0.7)] transition-[transform,box-shadow,filter] duration-200 hover:brightness-110 active:scale-95 active:shadow-none"
              >
                <Search className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">Rechercher</span>
              </button>
            </div>
          </form>

          {/* Matières populaires : pastille à la couleur de la matière */}
          <nav
            className="mt-5 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Matières populaires"
          >
            {disciplines.map(({ value, label, icon: Icon, solid }) => (
              <Link
                key={value}
                to={libraryPath({ disciplines: [value] })}
                className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card py-1 pl-1 pr-3 text-sm font-medium transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-warm-md active:scale-95"
              >
                <span
                  aria-hidden
                  className={cn(
                    'grid h-6 w-6 place-items-center rounded-full text-primary-foreground transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-110',
                    solid,
                  )}
                >
                  <Icon className="h-3 w-3" />
                </span>
                {label}
              </Link>
            ))}
          </nav>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to={isAuthenticated ? '/studio?action=publish' : '/register'}
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-ink-foreground shadow-warm-md transition-transform duration-200 hover:-translate-y-0.5 active:scale-95"
            >
              {isAuthenticated ? (
                <Upload className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5" aria-hidden />
              ) : (
                <UserPlus className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" aria-hidden />
              )}
              {isAuthenticated ? 'Publier un document' : 'Créer un compte gratuit'}
            </Link>
            <Link
              to="/application"
              className="group inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-warm-md active:scale-95"
            >
              <Smartphone className="h-4 w-4 transition-transform duration-300 group-hover:rotate-[-10deg]" aria-hidden />
              L’application Android
            </Link>
          </div>
        </div>

        {/* Illustration : une bibliothèque où l'on lit, cherche et partage ensemble. */}
        <div className="hidden lg:col-span-6 lg:block">
          <img
            src="/hero.avif"
            alt=""
            width={1200}
            height={960}
            fetchPriority="high"
            decoding="async"
            className="mx-auto w-full max-w-[36rem] select-none motion-safe:animate-float-slow"
            draggable={false}
          />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
