import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileEdit,
  GraduationCap,
  Home,
  type LucideIcon,
} from 'lucide-react';
import { DISCIPLINES } from '@/lib/content';
import { cn } from '@/lib/utils';

const SECTIONS: { to: string; label: string; icon: LucideIcon; isActive: (path: string) => boolean }[] = [
  { to: '/', label: 'Accueil', icon: Home, isActive: (path) => path === '/' },
  { to: '/explore', label: 'Explorer', icon: Compass, isActive: (path) => path.startsWith('/explore') },
  { to: '/courses', label: 'Cours', icon: BookOpen, isActive: (path) => path.startsWith('/courses') },
  { to: '/exercises', label: 'Exercices', icon: FileEdit, isActive: (path) => path.startsWith('/exercises') },
  { to: '/exams', label: "Sujets d'examen", icon: GraduationCap, isActive: (path) => path.startsWith('/exams') },
];

const LISTS = ['/courses', '/exercises', '/exams'];

const BAR_DISCIPLINES = DISCIPLINES.filter((d) => d.value !== 'autre');

/** Distance parcourue par un clic sur une flèche. */
const SCROLL_STEP = 280;

/**
 * Barre des rubriques, sous l'en-tête.
 *
 * Les pages du site restent fixes à gauche ; seules les matières défilent à
 * côté. Un fondu et une flèche n'apparaissent que du côté où il reste des
 * matières à voir. Une matière s'ouvre dans la section en cours (cours,
 * exercices ou sujets d'examen).
 */
export const CategoryBar = () => {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const scroller = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const base = LISTS.find((list) => pathname.startsWith(list)) ?? '/courses';
  const onList = LISTS.includes(pathname);
  const activeDiscipline = onList ? params.get('discipline') : null;

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 2,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
    });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    measure();
    // La largeur des libellés change une fois les polices chargées
    document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  // La matière active reste visible, même si elle est loin dans la liste
  useEffect(() => {
    scroller.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeDiscipline]);

  const scrollBy = (direction: 1 | -1) =>
    scroller.current?.scrollBy({ left: direction * SCROLL_STEP, behavior: 'smooth' });

  const fade = `linear-gradient(to right, ${edges.start ? 'black 0' : 'transparent 0, black 2.5rem'}, ${
    edges.end ? 'black 100%' : 'black calc(100% - 2.5rem), transparent 100%'
  })`;

  return (
    <nav aria-label="Rubriques" className="bg-surface">
      <div className="page-container flex items-center gap-2 py-2 text-sm">
        {/* Pages du site : toujours visibles. Icône seule jusqu'aux grands écrans. */}
        <ul className="flex shrink-0 items-center gap-1">
          {SECTIONS.map(({ to, label, icon: Icon, isActive }) => {
            const active = isActive(pathname) && !activeDiscipline;
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  aria-label={label}
                  title={label}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 font-semibold transition-colors lg:px-3.5',
                    active ? 'bg-foreground text-background' : 'text-foreground/80 hover:bg-background hover:text-foreground',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="hidden lg:inline">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />

        {/* Matières : seule cette partie défile */}
        <div className="relative min-w-0 flex-1">
          <ul
            ref={scroller}
            onScroll={measure}
            aria-label="Matières"
            className="flex items-center gap-1 overflow-x-auto scrollbar-none"
            style={{ maskImage: fade, WebkitMaskImage: fade }}
          >
            {BAR_DISCIPLINES.map(({ value, label, icon: Icon, text }) => {
              const active = activeDiscipline === value;
              return (
                <li key={value} className="shrink-0">
                  <Link
                    to={`${base}?discipline=${value}`}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 transition-colors',
                      active
                        ? 'bg-background font-semibold text-foreground shadow-warm'
                        : 'text-muted-foreground hover:bg-background hover:text-foreground',
                    )}
                  >
                    <Icon className={cn('h-4 w-4 shrink-0', text)} aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {!edges.start && <ScrollButton direction={-1} onClick={() => scrollBy(-1)} />}
          {!edges.end && <ScrollButton direction={1} onClick={() => scrollBy(1)} />}
        </div>
      </div>
    </nav>
  );
};

/** Flèche de défilement : utile à la souris, inutile au doigt (masquée sur mobile). */
const ScrollButton = ({ direction, onClick }: { direction: 1 | -1; onClick: () => void }) => {
  const Icon = direction < 0 ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction < 0 ? 'Matières précédentes' : 'Matières suivantes'}
      className={cn(
        'absolute top-1/2 hidden h-7 w-7 -translate-y-1/2 place-items-center rounded-full border border-border bg-background text-foreground shadow-warm transition-colors hover:bg-muted md:grid',
        direction < 0 ? 'left-0' : 'right-0',
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  );
};
