import { useState } from 'react';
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
  /** Documents réels montrés en pile : le fonds est sa propre vitrine. */
  recent?: Course[];
}

const QUICK_DISCIPLINES = DISCIPLINES.filter((d) => d.value !== 'autre').slice(0, 6);

const TILT = [-2.5, 1.5, -0.75];

export const HeroSection = ({ stats, recent = [] }: HeroSectionProps) => {
  const [term, setTerm] = useState('');
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const query = term.trim();
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/courses');
  };

  const stack = recent.slice(0, 3);
  const hasCount = Boolean(stats && stats.documents > 0);

  return (
    <section className="border-b border-border bg-surface">
      <div className="page-container grid gap-12 py-14 md:py-20 lg:grid-cols-12 lg:gap-10">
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
            <div className="flex items-stretch rounded-md border-2 border-foreground/85 bg-card">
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

          <nav className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-sm" aria-label="Disciplines">
            {QUICK_DISCIPLINES.map(({ value, label, text }) => (
              <Link
                key={value}
                to={`/courses?discipline=${value}`}
                className={cn('font-medium underline decoration-1 underline-offset-4 hover:decoration-2', text)}
              >
                {label}
              </Link>
            ))}
            <Link to="/courses" className="text-muted-foreground underline underline-offset-4 hover:text-foreground">
              toutes les disciplines
            </Link>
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

        {/* Les trois derniers dépôts, empilés — de vrais documents, cliquables */}
        {stack.length > 0 && (
          <div className="hidden lg:col-span-5 lg:block">
            <ul className="relative mx-auto max-w-[17rem]">
              {stack.map((course, index) => {
                const subject = getDiscipline(course.discipline);
                return (
                  <li
                    key={course.id}
                    className={cn('transition-transform duration-200 hover:z-10', index > 0 && '-mt-14')}
                    style={{ transform: `rotate(${TILT[index]}deg)`, zIndex: index }}
                  >
                    <Link
                      to={`/courses/${course.id}`}
                      className="block overflow-hidden rounded-lg border border-border bg-card shadow-warm-md transition-transform duration-200 hover:-translate-y-1.5"
                    >
                      <ContentCover
                        title={course.title}
                        discipline={course.discipline}
                        fileType={course.typeFile}
                        imageUrl={course.mainImageUrl}
                        className="aspect-[16/9] w-full border-b border-border"
                      />
                      <div className="p-4">
                        <span className={cn('text-xs font-semibold uppercase tracking-wider', subject.text)}>
                          {subject.label}
                        </span>
                        <p className="mt-1 line-clamp-2 text-sm font-semibold leading-snug">{course.title}</p>
                        <p className="mt-1.5 truncate text-xs text-muted-foreground">{course.teacherName}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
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
