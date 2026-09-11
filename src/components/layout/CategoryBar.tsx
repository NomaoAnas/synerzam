import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { DISCIPLINES } from '@/lib/content';
import { cn } from '@/lib/utils';

const SECTIONS = [
  { to: '/', label: 'Accueil', isActive: (path: string) => path === '/' },
  { to: '/courses', label: 'Cours', isActive: (path: string) => path.startsWith('/courses') },
  { to: '/exercises', label: 'Exercices', isActive: (path: string) => path.startsWith('/exercises') },
  { to: '/exams', label: "Sujets d'examen", isActive: (path: string) => path.startsWith('/exams') },
];

const LISTS = ['/courses', '/exercises', '/exams'];

const BAR_DISCIPLINES = DISCIPLINES.filter((d) => d.value !== 'autre');

/**
 * Barre des rubriques, sous l'en-tête.
 *
 * Comme sur les grandes bibliothèques en ligne : les sections, puis toutes les
 * matières, toujours à portée de clic. Une matière s'ouvre dans la section en
 * cours (cours, exercices ou sujets d'examen).
 */
export const CategoryBar = () => {
  const { pathname } = useLocation();
  const [params] = useSearchParams();

  const base = LISTS.find((list) => pathname.startsWith(list)) ?? '/courses';
  const onList = LISTS.includes(pathname);
  const activeDiscipline = onList ? params.get('discipline') : null;

  return (
    <nav aria-label="Rubriques" className="bg-surface">
      <div className="page-container">
        <ul className="-mx-1 flex items-center gap-1 overflow-x-auto py-2 text-sm scrollbar-none">
          {SECTIONS.map(({ to, label, isActive }) => {
            const active = isActive(pathname) && !activeDiscipline;
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-8 items-center whitespace-nowrap rounded-full px-3.5 font-semibold transition-colors',
                    active ? 'bg-foreground text-background' : 'text-foreground/80 hover:bg-background hover:text-foreground',
                  )}
                >
                  {label}
                </Link>
              </li>
            );
          })}

          <li aria-hidden className="mx-2 h-5 w-px shrink-0 bg-border" />

          {BAR_DISCIPLINES.map(({ value, label, solid }) => {
            const active = activeDiscipline === value;
            return (
              <li key={value}>
                <Link
                  to={`${base}?discipline=${value}`}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-full px-3 transition-colors',
                    active
                      ? 'bg-background font-semibold text-foreground shadow-warm'
                      : 'text-muted-foreground hover:bg-background hover:text-foreground',
                  )}
                >
                  <span className={cn('h-2 w-2 shrink-0 rounded-full', solid)} aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
};
