import { cn } from '@/lib/utils';

const Bar = ({ className }: { className?: string }) => (
  <div className={cn('rounded bg-muted', className)} />
);

/** Squelette d'une carte : mêmes proportions que la carte réelle, pas de saut de mise en page. */
export const ContentCardSkeleton = () => (
  <div className="animate-pulse overflow-hidden rounded-lg border border-border bg-card">
    <div className="aspect-[16/10] bg-muted" />
    <div className="space-y-3 p-5">
      <Bar className="h-4 w-24" />
      <Bar className="h-5 w-full" />
      <Bar className="h-5 w-3/5" />
      <div className="flex items-center gap-2 pt-3">
        <div className="h-7 w-7 rounded-full bg-muted" />
        <Bar className="h-3.5 w-28" />
      </div>
    </div>
  </div>
);

export const ContentGridSkeleton = ({ count = 6 }: { count?: number }) => (
  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
    {Array.from({ length: count }, (_, i) => (
      <ContentCardSkeleton key={i} />
    ))}
  </div>
);
