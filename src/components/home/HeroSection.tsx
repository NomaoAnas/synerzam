import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Smartphone, Upload, UserPlus } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { DocumentThumb, DocumentThumbSkeleton } from '@/components/documents/DocumentThumb';
import { DISCIPLINES } from '@/lib/content';
import { libraryPath } from '@/lib/library';
import { resolveThumbnail } from '@/lib/thumbnails';
import type { Course } from '@/types';
import { cn } from '@/lib/utils';

interface HeroSectionProps {
  /** Cours publics : classent les matières populaires. */
  courses?: Course[];
  /** Exercices et sujets publics : comptent aussi dans les matières. */
  exercises?: { discipline: string }[];
  /** Vrai tant que les cours n'ont pas encore été chargés. */
  loading?: boolean;
}

/** Trois pages posées en éventail ; celle du milieu passe devant. Chacune
 *  flotte à son rythme, très lentement, pour que le bureau paraisse vivant. */
const LAYOUT = [
  { position: 'left-[4%] top-[20%] w-[31%]', rotate: -8, z: 1, delay: '0s' },
  { position: 'left-[33%] top-[6%] w-[35%]', rotate: -1.5, z: 3, delay: '-3s' },
  { position: 'left-[64%] top-[17%] w-[31%]', rotate: 7, z: 2, delay: '-6s' },
];

/** Pages d'illustration, quand aucun document n'est encore là : des intitulés
 *  génériques, sans lien, que le fonds réel remplace dès qu'il existe. */
const SAMPLE_PAGES = [
  { title: 'La Révolution française', discipline: 'histoire' },
  { title: 'Les fonctions dérivées', discipline: 'mathematique' },
  { title: 'Le subjonctif présent', discipline: 'francais' },
];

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

export const HeroSection = ({ courses = [], exercises = [], loading = false }: HeroSectionProps) => {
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

  // Documents publics en priorité pour la vitrine ; avec une seule ou deux
  // pages, on garde celle du centre.
  const pages = courses.filter((course) => course.visibility !== 'private').slice(0, 3);
  const slots = pages.length === 1 ? [LAYOUT[1]] : pages.length === 2 ? [LAYOUT[0], LAYOUT[1]] : LAYOUT;
  const showSkeleton = loading && pages.length === 0;
  // Fonds vide ou illisible : des pages d'illustration gardent le bureau garni.
  const showSamples = !showSkeleton && pages.length === 0;

  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      {/* Halo bordeaux très léger derrière l'illustration. */}
      <div
        aria-hidden
        className="absolute -right-40 top-10 -z-10 h-[34rem] w-[34rem] rounded-full bg-primary/[0.07] blur-3xl"
      />

      <div className="page-container grid grid-cols-1 items-center gap-12 py-12 md:py-20 lg:grid-cols-12">
        {/* min-w-0 : la rangée de matières défile dans la colonne au lieu de l'élargir. */}
        <div className="min-w-0 animate-fade-in lg:col-span-6">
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
                placeholder="Un chapitre, un sujet, une matière…"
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

        {/* Bureau de lecture : trois vraies pages du fonds, posées en éventail */}
        <div className="relative hidden h-[24rem] lg:col-span-6 lg:block xl:h-[27rem]" aria-busy={showSkeleton || undefined}>
          <div
            aria-hidden
            className="absolute inset-x-[4%] bottom-0 top-[24%] rounded-[2rem] border border-border bg-surface shadow-warm"
          />
          <div
            aria-hidden
            className="absolute inset-x-[4%] bottom-0 top-[24%] rounded-[2rem] [background-image:radial-gradient(hsl(var(--border))_1px,transparent_1px)] [background-size:18px_18px] opacity-70"
          />

          {showSkeleton ? (
            // Pendant le chargement : trois pages vides, aux mêmes places et
            // inclinaisons que les vraies, qui viendront s'y poser sans saut.
            <>
              <span className="sr-only" role="status">
                Chargement des derniers documents…
              </span>
              {LAYOUT.map((slot, index) => (
                <div
                  key={index}
                  aria-hidden
                  className={cn('absolute', slot.position)}
                  style={{ transform: `rotate(${slot.rotate}deg)`, zIndex: slot.z }}
                >
                  <DocumentThumbSkeleton className="rounded-[4px] border border-border shadow-warm-lg" />
                </div>
              ))}
            </>
          ) : (
            (showSamples ? SAMPLE_PAGES : pages).map((page, index) => {
              const slot = showSamples ? LAYOUT[index] : slots[index];
              const course = showSamples ? null : (page as Course);
              const thumb = (
                <div style={{ transform: `rotate(${slot.rotate}deg)` }}>
                  <DocumentThumb
                    title={page.title}
                    discipline={page.discipline}
                    fileType={course?.typeFile ?? 'pdf'}
                    thumbnail={course ? resolveThumbnail(course) : undefined}
                    className="rounded-[4px] border border-border shadow-warm-lg"
                  />
                </div>
              );
              return (
                <div
                  key={course?.id ?? page.title}
                  className={cn('absolute motion-safe:animate-float-slow', slot.position)}
                  style={{ zIndex: slot.z, animationDelay: slot.delay }}
                >
                  {course ? (
                    <Link to={`/courses/${course.id}`} aria-label={course.title} className="block animate-page-in">
                      {thumb}
                    </Link>
                  ) : (
                    <div aria-hidden>{thumb}</div>
                  )}
                </div>
              );
            })
          )}
        </div>      </div>
    </section>
  );
};

export default HeroSection;
