import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/authStore';
import { DocumentThumb, DocumentThumbSkeleton } from '@/components/documents/DocumentThumb';
import { DISCIPLINES, formatCount } from '@/lib/content';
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
  /** Vrai tant que les cours n'ont pas encore été chargés. */
  loading?: boolean;
}

/** Trois pages posées en éventail ; celle du milieu passe devant. */
const LAYOUT = [
  { position: 'left-[3%] top-[18%] w-[33%]', rotate: -7, z: 1 },
  { position: 'left-[32%] top-[4%] w-[36%]', rotate: -1.5, z: 3 },
  { position: 'left-[63%] top-[15%] w-[33%]', rotate: 6, z: 2 },
];

export const HeroSection = ({ stats, courses = [], loading = false }: HeroSectionProps) => {
  const [term, setTerm] = useState('');
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const query = term.trim();
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/courses');
  };

  // Les matières les mieux fournies passent en tête, avec leur nombre de cours.
  const disciplines = useMemo(() => {
    const counts = new Map<string, number>();
    for (const course of courses) counts.set(course.discipline, (counts.get(course.discipline) ?? 0) + 1);
    return DISCIPLINES.filter((d) => d.value !== 'autre')
      .map((d) => ({ ...d, count: counts.get(d.value) ?? 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [courses]);

  // Documents publics en priorité pour la vitrine ; avec une seule ou deux
  // pages, on garde celle du centre.
  const pages = courses.filter((course) => course.visibility !== 'private').slice(0, 3);
  const slots = pages.length === 1 ? [LAYOUT[1]] : pages.length === 2 ? [LAYOUT[0], LAYOUT[1]] : LAYOUT;
  const showSkeleton = loading && pages.length === 0;

  return (
    <section className="border-b border-border">
      <div className="page-container grid items-center gap-10 py-12 md:py-16 lg:grid-cols-12">
        <div className="lg:col-span-6">
          {stats && stats.documents > 0 && (
            <p className="text-sm font-semibold text-primary">
              <span className="font-numeric">{formatCount(stats.documents)}</span> documents ·{' '}
              <span className="font-numeric">{formatCount(stats.contributors)}</span> membres
            </p>
          )}

          <h1 className="mt-3 max-w-xl text-[2rem] leading-[1.1] tracking-tight md:text-5xl md:leading-[1.05]">
            Les cours et exercices corrigés de toute une communauté.
          </h1>

          <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground md:text-lg">
            Cherchez un chapitre, lisez-le sur place, téléchargez-le. Et partagez les vôtres.
          </p>

          <form onSubmit={submit} className="mt-7 max-w-xl" role="search">
            <div className="flex items-center rounded-full border-2 border-border bg-card p-1 shadow-warm transition-colors focus-within:border-primary">
              <Search className="ml-3 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
              <input
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Suites numériques, cinématique, conjugaison…"
                aria-label="Chercher un document"
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" className="h-11 shrink-0 rounded-full px-6">
                Rechercher
              </Button>
            </div>
          </form>

          {/* Matières populaires : pastille à la couleur de la matière et nombre de cours */}
          <nav className="mt-5 flex max-w-xl flex-wrap items-center gap-2" aria-label="Matières populaires">
            <span className="mr-1 text-sm text-muted-foreground">Populaires :</span>
            {disciplines.map(({ value, label, icon: Icon, solid, count }) => (
              <Link
                key={value}
                to={`/courses?discipline=${value}`}
                className="group inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3 text-sm font-medium transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-warm-md"
              >
                <span
                  aria-hidden
                  className={cn('grid h-6 w-6 place-items-center rounded-full text-primary-foreground', solid)}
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

          {!isAuthenticated && (
            <p className="mt-7 text-sm text-muted-foreground">
              <Link
                to="/register"
                className="group inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                Créez un compte gratuit
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>{' '}
              pour déposer vos propres documents.
            </p>
          )}
        </div>

        {/* Montage de vraies pages du fonds, posées sur un plan de travail */}
        {(pages.length > 0 || showSkeleton) && (
          <div
            className="relative hidden h-[22rem] lg:col-span-6 lg:block xl:h-[25rem]"
            aria-busy={showSkeleton || undefined}
          >
            <div aria-hidden className="absolute inset-x-[6%] bottom-0 top-[22%] rounded-2xl bg-surface" />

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
              pages.map((course, index) => {
                const slot = slots[index];
                return (
                  <Link
                    key={course.id}
                    to={`/courses/${course.id}`}
                    aria-label={course.title}
                    className={cn(
                      'absolute block animate-page-in transition-transform duration-300 ease-out hover:z-10 hover:-translate-y-2 hover:!rotate-0',
                      slot.position,
                    )}
                    style={{ transform: `rotate(${slot.rotate}deg)`, zIndex: slot.z }}
                  >
                    <DocumentThumb
                      title={course.title}
                      discipline={course.discipline}
                      fileType={course.typeFile}
                      thumbnail={resolveThumbnail(course)}
                      className="rounded-[4px] border border-border shadow-warm-lg"
                    />
                  </Link>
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
