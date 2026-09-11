import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { DocumentThumb } from '@/components/documents/DocumentThumb';
import { getDiscipline } from '@/lib/content';
import type { Thumbnail } from '@/lib/thumbnails';
import { cn } from '@/lib/utils';

export interface DisciplineGroup {
  value: string;
  counts: { courses: number; exercises: number; exams: number };
  /** Quelques documents de la matière, pour composer l'aperçu de la tuile. */
  samples: { id: string; title: string; typeFile?: string; thumbnail: Thumbnail | null; examLabel?: string }[];
}

interface DisciplineShelfProps {
  /** Déjà triées : les deux premières deviennent des tuiles larges. */
  groups: DisciplineGroup[];
}

/** Éventail des pages sur la tuile, et ce qu'il devient au survol. */
const FAN = [
  '-rotate-6 group-hover:-rotate-[10deg] group-hover:-translate-x-1',
  'rotate-0 group-hover:-translate-y-1.5',
  'rotate-6 group-hover:rotate-[10deg] group-hover:translate-x-1',
];

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/**
 * « Explorer par matière ».
 *
 * Chaque matière montre ce qu'elle contient vraiment : le détail de ses
 * documents (cours, exercices, sujets) et un éventail de ses pages. Les deux
 * matières les mieux fournies prennent une tuile large.
 */
export const DisciplineShelf = ({ groups }: DisciplineShelfProps) => (
  <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
    {groups.map((group, index) => {
      const { value, label, icon: Icon, soft, solid } = getDiscipline(group.value);
      const { courses, exercises, exams } = group.counts;
      const total = courses + exercises + exams;
      const featured = index < 2 && total > 0;

      const summary =
        [
          courses && plural(courses, 'cours', 'cours'),
          exercises && plural(exercises, 'exercice', 'exercices'),
          exams && plural(exams, 'sujet', 'sujets'),
        ]
          .filter(Boolean)
          .join(' · ') || 'Bientôt disponible';

      // On ouvre la section qui a du contenu, dans l'ordre cours → exercices → sujets.
      const section = courses ? '/courses' : exercises ? '/exercises' : exams ? '/exams' : '/courses';
      const pages = group.samples.slice(0, featured ? 3 : 2);

      return (
        <li key={value} className={cn(featured && 'col-span-2')}>
          <Link
            to={`${section}?discipline=${value}`}
            className={cn(
              'group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card p-4 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-foreground/15 hover:shadow-warm-lg md:p-5',
              featured ? 'min-h-[11rem] md:min-h-[12.5rem]' : 'min-h-[9.5rem]',
              total === 0 && 'opacity-70',
            )}
          >
            {/* Lavis de la matière, qui s'intensifie au survol */}
            <span
              aria-hidden
              className={cn('absolute inset-0 opacity-[0.06] transition-opacity duration-200 group-hover:opacity-[0.11]', solid)}
            />

            <span className="relative flex items-start justify-between">
              <span className={cn('grid place-items-center rounded-lg', soft, featured ? 'h-11 w-11' : 'h-9 w-9')}>
                <Icon className={featured ? 'h-5 w-5' : 'h-[1.1rem] w-[1.1rem]'} aria-hidden />
              </span>
              <ArrowUpRight
                className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                aria-hidden
              />
            </span>

            <span className={cn('relative mt-auto pt-6', pages.length > 0 && (featured ? 'max-w-[55%]' : 'max-w-[62%]'))}>
              <span className={cn('block font-bold leading-tight text-foreground', featured ? 'text-xl md:text-2xl' : 'text-base')}>
                {label}
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">{summary}</span>
            </span>

            {/* Éventail de pages de la matière, qui dépasse du bas de la tuile */}
            {pages.length > 0 && (
              <span aria-hidden className={cn('absolute flex items-end', featured ? '-bottom-7 right-5' : '-bottom-6 right-3')}>
                {pages.map((doc, position) => (
                  <DocumentThumb
                    key={doc.id}
                    title={doc.title}
                    discipline={value}
                    fileType={doc.typeFile}
                    thumbnail={doc.thumbnail}
                    examLabel={doc.examLabel}
                    className={cn(
                      'rounded-[3px] border border-border shadow-warm-md transition-transform duration-300 ease-out',
                      featured ? 'w-[4.5rem] md:w-[5.25rem]' : 'w-[3.25rem]',
                      position > 0 && (featured ? '-ml-6' : '-ml-5'),
                      FAN[pages.length === 2 ? position * 2 : position],
                    )}
                  />
                ))}
              </span>
            )}
          </Link>
        </li>
      );
    })}
  </ul>
);
