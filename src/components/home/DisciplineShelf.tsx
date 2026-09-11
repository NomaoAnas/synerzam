import { Link } from 'react-router-dom';
import { DISCIPLINES } from '@/lib/content';
import { cn } from '@/lib/utils';

interface DisciplineShelfProps {
  /** Nombre de documents par matière, pour l'indiquer sous chaque nom. */
  counts?: Record<string, number>;
}

/**
 * « Explorer par matière » : une tuile par discipline, avec son signe et le
 * nombre de documents qu'elle contient, comme les rubriques d'un catalogue.
 */
export const DisciplineShelf = ({ counts = {} }: DisciplineShelfProps) => (
  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
    {DISCIPLINES.filter((d) => d.value !== 'autre').map(({ value, label, icon: Icon, soft }) => {
      const count = counts[value] ?? 0;
      return (
        <li key={value}>
          <Link
            to={`/courses?discipline=${value}`}
            className="group flex h-full items-center gap-3 rounded-lg border border-border bg-card p-3.5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-warm-md"
          >
            <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-lg', soft)}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                {label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {count > 0 ? `${count} document${count > 1 ? 's' : ''}` : 'Bientôt'}
              </span>
            </span>
          </Link>
        </li>
      );
    })}
  </ul>
);
