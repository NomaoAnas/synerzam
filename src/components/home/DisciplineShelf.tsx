import { Link } from 'react-router-dom';
import { DISCIPLINES } from '@/lib/content';
import { cn } from '@/lib/utils';

/**
 * Rayonnage des disciplines : chaque matière porte sa couleur et son signe,
 * comme les rubriques d'une bibliothèque.
 */
export const DisciplineShelf = () => (
  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    {DISCIPLINES.filter((d) => d.value !== 'autre').map(({ value, label, icon: Icon, text, soft }) => (
      <li key={value}>
        <Link
          to={`/courses?discipline=${value}`}
          className="group flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/45 hover:bg-accent/40"
        >
          <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-md', soft)}>
            <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className={cn('block truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary')}>
              {label}
            </span>
            <span className={cn('block text-xs', text)}>Voir les documents</span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
);
