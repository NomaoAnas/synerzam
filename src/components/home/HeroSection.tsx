import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Smartphone, Upload } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { DocumentThumb, DocumentThumbSkeleton } from '@/components/documents/DocumentThumb';
import { DISCIPLINES, formatCount } from '@/lib/content';
import { libraryPath } from '@/lib/library';
import { resolveThumbnail } from '@/lib/thumbnails';
import type { Course } from '@/types';
import { cn } from '@/lib/utils';

export interface HeroStats {
  documents: number;
  contributors: number;
}

interface HeroSectionProps {
  stats?: HeroStats;
  /** Cours publics : alimentent le montage de pages et le décompte par matière. */
  courses?: Course[];
  /** Exercices et sujets publics : comptent dans les matières. */
  exercises?: { discipline: string }[];
  /** Vrai tant que les cours n'ont pas encore été chargés. */
  loading?: boolean;
}

/** Familles proposées au-dessus de la recherche : la pastille glisse de l'une à l'autre. */
const KINDS = [
  { value: '', label: 'Tout' },
  { value: 'course', label: 'Cours' },
  { value: 'exercise', label: 'Exercices' },
  { value: 'exam', label: 'Sujets' },
  { value: 'book', label: 'Ouvrages' },
] as const;

const PLACEHOLDERS: Record<string, string> = {
  '': 'Suites numériques, cinématique, conjugaison…',
  course: 'Un chapitre : les fonctions dérivées…',
  exercise: 'Des exercices corrigés sur les probabilités…',
  exam: 'Bac 2024 de physique, devoir de maths…',
  book: 'Un dictionnaire, une œuvre au programme…',
};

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

export const HeroSection = ({ stats, courses = [], exercises = [], loading = false }: HeroSectionProps) => {
  const [term, setTerm] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number]['value']>('');
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  // Pastille des familles : mesurée sur l'onglet actif, elle glisse jusqu'à lui.
  const tabsRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const active = tabsRef.current?.querySelector<HTMLElement>('[data-active="true"]');
      if (active) setPill({ left: active.offsetLeft, width: active.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [kind]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(libraryPath({ search: term.trim(), kinds: kind ? [kind] : [] }));
  };

  // Les matières les mieux fournies passent en tête, avec leur nombre de cours.
  const disciplines = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { discipline } of [...courses, ...exercises]) counts.set(discipline, (counts.get(discipline) ?? 0) + 1);
    return DISCIPLINES.filter((d) => d.value !== 'autre')
      .map((d) => ({ ...d, count: counts.get(d.value) ?? 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [courses, exercises]);

  // Matières réellement couvertes par le fonds, cours et exercices compris.
  const disciplineCount = useMemo(
    () => new Set([...courses, ...exercises].map(({ discipline }) => discipline).filter(Boolean)).size,
    [courses, exercises],
  );

  // Documents publics en priorité pour la vitrine ; avec une seule ou deux
  // pages, on garde celle du centre.
  const pages = courses.filter((course) => course.visibility !== 'private').slice(0, 3);
  const slots = pages.length === 1 ? [LAYOUT[1]] : pages.length === 2 ? [LAYOUT[0], LAYOUT[1]] : LAYOUT;
  const showSkeleton = loading && pages.length === 0;
  // Fonds vide ou illisible : des pages d'illustration gardent le bureau garni.
  const showSamples = !showSkeleton && pages.length === 0;
  const plural = (count: number, one: string, many: string) => (count > 1 ? many : one);
  const figures = [
    stats && stats.documents > 0 && {
      value: formatCount(stats.documents),
      label: plural(stats.documents, 'document', 'documents'),
    },
    // Le nombre de membres ne s'affiche qu'à partir de dix : « 1 membre » desservirait le site.
    stats && stats.contributors >= 10 && {
      value: formatCount(stats.contributors),
      label: plural(stats.contributors, 'membre', 'membres'),
    },
    disciplineCount > 0 && { value: String(disciplineCount), label: plural(disciplineCount, 'matière', 'matières') },
  ].filter(Boolean) as { value: string; label: string }[];

  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      {/* Papier ligné, qui s'efface vers le bas : on écrit sur une page. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 [background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_31px,hsl(var(--paper-line)/0.7)_31px,hsl(var(--paper-line)/0.7)_32px)] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />
      {/* Marge rouge du cahier, et un halo bordeaux très léger derrière les pages. */}
      <div aria-hidden className="absolute inset-y-0 left-[max(1rem,calc(50%-640px))] -z-10 hidden w-px bg-primary/15 xl:block" />
      <div
        aria-hidden
        className="absolute -right-40 top-10 -z-10 h-[34rem] w-[34rem] rounded-full bg-primary/[0.07] blur-3xl"
      />

      <div className="page-container grid items-center gap-12 py-12 md:py-20 lg:grid-cols-12">
        <div className="animate-fade-in lg:col-span-6">
          {/* La phrase de marque répond à Amadou Hampâté Bâ : ici, le savoir reste. */}
          <h1 className="max-w-xl text-[2.6rem] font-bold leading-[1.02] tracking-tight md:text-[4.1rem] md:leading-[0.98]">
            Ici, le savoir{' '}
            <span className="relative inline-block whitespace-nowrap text-primary">
              ne brûle plus.
              <HandUnderline />
            </span>
          </h1>

          <figure className="mt-7 max-w-lg border-l-2 border-primary/60 pl-4">
            <blockquote className="font-serif text-lg italic leading-snug text-foreground/85 md:text-xl">
              « En Afrique, quand un vieillard meurt, c’est une bibliothèque qui brûle. »
            </blockquote>
            <figcaption className="mt-1.5 text-sm font-semibold text-muted-foreground">Amadou Hampâté Bâ</figcaption>
          </figure>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground md:text-lg">
            Sur SynerZam, chaque cours, chaque sujet, chaque corrigé déposé reste — pour tous ceux qui viendront
            après.
          </p>
          {/* Recherche : une famille à choisir, puis les mots. */}
          <form onSubmit={submit} className="mt-8 max-w-xl" role="search">
            <div
              ref={tabsRef}
              role="tablist"
              aria-label="Type de document"
              className="relative mb-2 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-card/80 p-1 backdrop-blur [scrollbar-width:none]"
            >
              {pill && (
                <span
                  aria-hidden
                  className="absolute inset-y-1 rounded-full bg-ink transition-[left,width] duration-500 ease-[cubic-bezier(.34,1.4,.64,1)]"
                  style={{ left: pill.left, width: pill.width }}
                />
              )}
              {KINDS.map((option) => {
                const active = option.value === kind;
                return (
                  <button
                    key={option.value || 'tout'}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-active={active}
                    onClick={() => setKind(option.value)}
                    className={cn(
                      'relative z-10 shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors duration-300 active:scale-95',
                      active ? 'text-ink-foreground' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="group/search flex items-center rounded-full border-2 border-border bg-card p-1.5 shadow-warm-md transition-colors duration-300 focus-within:border-primary">
              <Search
                className="ml-3 h-5 w-5 shrink-0 text-muted-foreground transition-colors group-focus-within/search:text-primary"
                aria-hidden
              />
              <input
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder={PLACEHOLDERS[kind]}
                aria-label="Chercher un document"
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                className="group/go inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-primary pl-5 pr-1.5 font-semibold text-primary-foreground shadow-[0_10px_24px_-10px_hsl(var(--primary)/0.7)] transition-[transform,box-shadow,filter] duration-200 hover:brightness-110 active:scale-95 active:shadow-none"
              >
                <span className="hidden sm:inline">Rechercher</span>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-foreground/15 transition-transform duration-300 group-hover/go:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </span>
              </button>
            </div>
          </form>

          {/* Matières populaires : pastille à la couleur de la matière et nombre de cours */}
          <nav className="mt-5 flex max-w-xl flex-wrap items-center gap-2" aria-label="Matières populaires">
            <span className="mr-1 text-sm text-muted-foreground">Populaires :</span>
            {disciplines.map(({ value, label, icon: Icon, solid, count }) => (
              <Link
                key={value}
                to={libraryPath({ disciplines: [value] })}
                className="group inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3 text-sm font-medium transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-warm-md active:scale-95"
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
                {count > 0 && (
                  <span className="font-numeric text-xs text-muted-foreground">
                    {count}
                    <span className="sr-only"> cours</span>
                  </span>
                )}
              </Link>
            ))}
          </nav>

          {/* Chiffres réels du fonds */}
          {figures.length > 0 && (
            <dl className="mt-9 flex max-w-xl divide-x divide-border">
              {figures.map((figure) => (
                <div key={figure.label} className="px-5 first:pl-0">
                  <dt className="sr-only">{figure.label}</dt>
                  <dd className="font-numeric text-2xl font-bold tracking-tight md:text-3xl">{figure.value}</dd>
                  <dd className="text-sm text-muted-foreground">{figure.label}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to={isAuthenticated ? '/studio?action=publish' : '/register'}
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-ink pl-5 pr-1.5 text-sm font-semibold text-ink-foreground shadow-warm-md transition-transform duration-200 hover:-translate-y-0.5 active:scale-95"
            >
              <Upload className="h-4 w-4" aria-hidden />
              {isAuthenticated ? 'Publier un document' : 'Créer un compte gratuit'}
              <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-foreground/10 transition-transform duration-300 group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" aria-hidden />
              </span>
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

        {/* Bureau de lecture : de vraies pages du fonds, posées en éventail */}
        {(pages.length > 0 || showSkeleton || showSamples) && (
          <div
            className="relative hidden h-[24rem] lg:col-span-6 lg:block xl:h-[27rem]"
            aria-busy={showSkeleton || undefined}
          >
            <div
              aria-hidden
              className="absolute inset-x-[4%] bottom-0 top-[24%] rounded-[2rem] border border-border bg-surface shadow-warm"
            />
            <div
              aria-hidden
              className="absolute inset-x-[4%] bottom-0 top-[24%] rounded-[2rem] [background-image:radial-gradient(hsl(var(--border))_1px,transparent_1px)] [background-size:18px_18px] opacity-70"
            />

            {showSamples ? (
              SAMPLE_PAGES.map((sample, index) => (
                <div
                  key={sample.title}
                  aria-hidden
                  className={cn('absolute motion-safe:animate-float-slow', LAYOUT[index].position)}
                  style={{ zIndex: LAYOUT[index].z, animationDelay: LAYOUT[index].delay }}
                >
                  <div style={{ transform: `rotate(${LAYOUT[index].rotate}deg)` }}>
                    <DocumentThumb
                      title={sample.title}
                      discipline={sample.discipline}
                      fileType="pdf"
                      className="rounded-[4px] border border-border shadow-warm-lg"
                    />
                  </div>
                </div>
              ))
            ) : showSkeleton ? (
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
              pages.map((course, index) => {
                const slot = slots[index];
                return (
                  <div
                    key={course.id}
                    className={cn('absolute motion-safe:animate-float-slow', slot.position)}
                    style={{ zIndex: slot.z, animationDelay: slot.delay }}
                  >
                    <Link
                      to={`/courses/${course.id}`}
                      aria-label={course.title}
                      className="block animate-page-in transition-transform duration-500 ease-[cubic-bezier(.34,1.4,.64,1)] hover:!rotate-0 hover:-translate-y-3 hover:scale-[1.03]"
                      style={{ transform: `rotate(${slot.rotate}deg)` }}
                    >
                      <DocumentThumb
                        title={course.title}
                        discipline={course.discipline}
                        fileType={course.typeFile}
                        thumbnail={resolveThumbnail(course)}
                        className="rounded-[4px] border border-border shadow-warm-lg"
                      />
                    </Link>
                  </div>
                );
              })
            )}

          </div>
        )}
      </div>
    </section>
  );
};

export default HeroSection;
