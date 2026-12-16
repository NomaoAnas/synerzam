import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
interface ShelfProps {
  title: string;
  description?: string;
  linkTo?: string;
  linkLabel?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Rayon horizontal de documents.
 *
 * Le principe des grandes bibliothèques en ligne : une rangée par thème, que
 * l'on fait défiler au doigt, à la molette ou avec les flèches. Les flèches se
 * désactivent aux extrémités, pour qu'on sache toujours s'il reste à voir.
 */
export const Shelf = ({ title, description, linkTo, linkLabel, children, className }: ShelfProps) => {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const start = el.scrollLeft <= 4;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    // Ne met à jour que si l'état change : évite une boucle de rendus.
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, [measure]);

  // Le contenu peut arriver après le premier rendu (chargement des données).
  useEffect(measure);

  const scroll = (direction: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  return (
    <section className={className}>
      <header className="mb-3 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg md:text-xl">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {linkTo && (
            <Link to={linkTo} className="mr-1 text-sm font-semibold text-primary hover:underline">
              {linkLabel ?? t('Tout voir')}
            </Link>
          )}
          <ArrowButton direction={-1} disabled={edges.start} onClick={() => scroll(-1)} />
          <ArrowButton direction={1} disabled={edges.end} onClick={() => scroll(1)} />
        </div>
      </header>

      <div
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto scroll-smooth px-4 pb-4 pt-2 scrollbar-none sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-2 lg:scroll-px-2 lg:px-2"
      >
        {children}
      </div>
    </section>
  );
};

/** Emplacement d'un document dans un rayon : largeur fixe, aligné au défilement. */
export const ShelfItem = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('w-[9.25rem] shrink-0 snap-start sm:w-[10.25rem] lg:w-[11rem]', className)}>{children}</div>
);

const ArrowButton = ({
  direction,
  disabled,
  onClick,
}: {
  direction: 1 | -1;
  disabled: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={direction === 1 ? t('Documents suivants') : t('Documents précédents')}
    className="hidden h-8 w-8 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35 md:grid"
  >
    {direction === 1 ? <ChevronRight className="h-4 w-4" aria-hidden /> : <ChevronLeft className="h-4 w-4" aria-hidden />}
  </button>
);
