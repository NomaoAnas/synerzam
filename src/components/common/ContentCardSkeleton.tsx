import { DOCUMENT_GRID, type GridDensity } from '@/components/cards/grid';

/** Squelette d'une vignette : mêmes proportions que la carte réelle, pas de saut de mise en page. */
export const ContentCardSkeleton = () => (
  <div className="animate-pulse" aria-hidden>
    <div className="aspect-[210/297] rounded-[4px] bg-muted" />
    <div className="mt-3 h-3.5 w-11/12 rounded bg-muted" />
    <div className="mt-2 h-3.5 w-3/5 rounded bg-muted" />
    <div className="mt-2.5 h-3 w-2/5 rounded bg-muted" />
  </div>
);

export const ContentGridSkeleton = ({
  count = 6,
  density = 'wide',
}: {
  count?: number;
  density?: GridDensity;
}) => (
  <div className={DOCUMENT_GRID[density]} aria-hidden>
    {Array.from({ length: count }, (_, i) => (
      <ContentCardSkeleton key={i} />
    ))}
  </div>
);
