import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { DISCIPLINES } from '@/lib/content';
import { cn } from '@/lib/utils';

/**
 * Les matières en aplats pleins.
 *
 * C'est le point d'entrée le plus utilisé après la recherche : chaque tuile
 * porte sa couleur en grand, de sorte qu'on vise la sienne sans lire.
 */
export const DisciplineShelf = () => (
  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
    {DISCIPLINES.filter((d) => d.value !== 'autre').map(({ value, label, icon: Icon, solid }) => (
      <li key={value}>
        <Link
          to={`/courses?discipline=${value}`}
          className={cn(
            'group relative flex h-28 flex-col justify-between overflow-hidden rounded-lg p-4 text-primary-foreground',
            'transition-transform duration-150 hover:-translate-y-1',
            solid,
          )}
        >
          <Icon
            aria-hidden
            className="absolute -bottom-3 -right-2 h-20 w-20 opacity-20 transition-transform duration-300 group-hover:scale-110"
            strokeWidth={1.25}
          />
          <ArrowUpRight
            aria-hidden
            className="relative h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100"
          />
          <span className="relative font-display text-base font-bold leading-tight">{label}</span>
        </Link>
      </li>
    ))}
  </ul>
);
