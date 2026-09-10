import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/authStore';
import { ContentCover } from '@/components/common/ContentCover';
import { DISCIPLINES, formatCount, getDiscipline } from '@/lib/content';
import type { Course } from '@/types';
import { cn } from '@/lib/utils';

export interface HeroStats {
  documents: number;
  contributors: number;
}

interface HeroSectionProps {
  stats?: HeroStats;
  /** Cours publics : alimentent la collection et le décompte par matière. */
  courses?: Course[];
}

/** Inclinaison des trois couvertures : un éventail léger, pas un empilement. */
const FAN = [
  { rotate: -5, lift: 0 },
  { rotate: 0, lift: -10 },
  { rotate: 5, lift: 0 },
];

export const HeroSection = ({ stats, courses = [] }: HeroSectionProps) => {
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
      .slice(0, 6);
  }, [courses]);

  const collection = courses.slice(0, 3);
  const hasCount = Boolean(stats && stats.documents > 0);

  return (
    <section className="bg-surface">
      <div className="page-container grid items-center gap-12 py-14 md:py-20 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          {/*
            Le titre énonce le fonds lui-même. Un chiffre réel dit mieux ce
            qu'est ce site qu'une formule sur le partage du savoir.
          */}
          <h1>
            {hasCount ? (
              <>
                <span className="font-numeric text-primary">{formatCount(stats!.documents)}</span> documents
                déposés par des élèves et des enseignants.
              </>
            ) : (
              <>Une bibliothèque de cours et d'exercices, tenue par ceux qui les écrivent.</>
            )}
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            Cherchez ce dont vous avez besoin, consultez-le sur place, téléchargez-le. Puis ajoutez le
            vôtre.
          </p>

          <form onSubmit={submit} className="mt-8 max-w-lg" role="search">
            <div className="flex items-stretch rounded-lg border-2 border-foreground/80 bg-card transition-colors focus-within:border-primary">
              <Search
                className="pointer-events-none ml-4 h-5 w-5 shrink-0 self-center text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Suites numériques, cinématique, conjugaison…"
                aria-label="Chercher un document"
                className="min-w-0 flex-1 bg-transparent px-3 py-3.5 text-base outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" className="m-1 shrink-0 px-5">
                Chercher
              </Button>
            </div>
          </form>

          {/*
            Les matières : chacune porte son signe dans une pastille à sa
            couleur, et le nombre de cours qu'elle contient.
          */}
          <nav className="mt-6 max-w-lg" aria-label="Parcourir par matière">
            <ul className="flex flex-wrap gap-2">
              {disciplines.map(({ value, label, icon: Icon, solid, ring, count }) => (
                <li key={value}>
                  <Link
                    to={`/courses?discipline=${value}`}
                    className={cn(
                      'group relative inline-flex items-center gap-2 overflow-hidden rounded-full border bg-card py-1 pl-1 pr-3.5 text-sm font-medium',
                      'transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-warm-md',
                      ring,
                    )}
                  >
                    {/* Lavis de la matière, révélé au survol */}
                    <span
                      aria-hidden
                      className={cn('absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-[0.09]', solid)}
                    />
                    <span
                      aria-hidden
                      className={cn(
                        'relative grid h-7 w-7 place-items-center rounded-full text-primary-foreground transition-transform duration-200 group-hover:scale-110',
                        solid,
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="relative text-foreground">{label}</span>
                    {count > 0 && (
                      <span className="relative font-numeric text-xs text-muted-foreground">
                        {count}
                        <span className="sr-only"> cours</span>
                      </span>
                    )}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/courses"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Toutes
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </li>
            </ul>
          </nav>

          {!isAuthenticated && (
            <p className="mt-8 text-sm text-muted-foreground">
              <Link
                to="/register"
                className="group inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                Créez un compte gratuit
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>{' '}
              pour déposer vos propres documents.
            </p>
          )}
        </div>

        {/* La collection : les trois derniers cours, en couvertures posées sur une étagère */}
        {collection.length > 0 && (
          <div className="hidden lg:col-span-5 lg:block">
            <div className="mb-5 flex items-baseline justify-between">
              <span className="eyebrow">Derniers dépôts</span>
              <Link to="/courses" className="text-xs font-medium text-primary hover:underline">
                Toute la collection
              </Link>
            </div>

            <ul className="flex items-end justify-center pb-3">
              {collection.map((course, index) => {
                const subject = getDiscipline(course.discipline);
                const { rotate, lift } = FAN[index] ?? FAN[1];
                return (
                  <li
                    key={course.id}
                    className={cn('group/book relative w-[8.75rem] xl:w-[9.5rem]', index > 0 && '-ml-4')}
                    style={{ zIndex: index === 1 ? 3 : 2 - index }}
                  >
                    <Link
                      to={`/courses/${course.id}`}
                      className="block overflow-hidden rounded-md border border-border bg-card shadow-warm-lg transition-transform duration-300 ease-out hover:!translate-y-[-14px] hover:!rotate-0"
                      style={{ transform: `translateY(${lift}px) rotate(${rotate}deg)` }}
                    >
                      <ContentCover
                        title={course.title}
                        discipline={course.discipline}
                        fileType={course.typeFile}
                        imageUrl={course.mainImageUrl}
                        className="aspect-[3/4] w-full"
                      />
                      {/* Étiquette de dos, comme sur un livre de bibliothèque */}
                      <div className="border-t border-border px-3 py-2.5">
                        <span className={cn('block text-[10px] font-semibold uppercase tracking-wider', subject.text)}>
                          {subject.label}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-xs font-semibold leading-snug">
                          {course.title}
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>

            {/* L'étagère */}
            <div aria-hidden className="mx-auto h-2 w-[92%] rounded-full bg-border shadow-warm-md" />
          </div>
        )}
      </div>

      {stats && stats.documents > 0 && (
        <div className="border-t border-border">
          <dl className="page-container flex flex-wrap items-center gap-x-8 gap-y-2 py-3.5 text-sm">
            <Figure value={formatCount(stats.documents)} label="documents" />
            <Figure value={String(DISCIPLINES.length)} label="disciplines" />
            <Figure value={formatCount(stats.contributors)} label="membres" />
          </dl>
        </div>
      )}
    </section>
  );
};

const Figure = ({ value, label }: { value: string; label: string }) => (
  <div className="flex items-baseline gap-2">
    <dt className="sr-only">{label}</dt>
    <dd className="font-display font-numeric text-lg font-semibold">{value}</dd>
    <span className="text-muted-foreground">{label}</span>
  </div>
);

export default HeroSection;
