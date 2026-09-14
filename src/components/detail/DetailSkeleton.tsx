const Bar = ({ className }: { className?: string }) => <div className={`rounded bg-muted ${className}`} />;

/** Squelette d'une fiche document, calé sur la mise en page réelle. */
export const DetailSkeleton = () => (
  <div className="page-container animate-pulse py-10 md:py-14" aria-hidden>
    <Bar className="h-4 w-32" />
    <Bar className="mt-6 h-3.5 w-56" />
    <Bar className="mt-4 h-10 w-full max-w-2xl" />
    <Bar className="mt-3 h-10 w-2/3 max-w-lg" />
    <div className="mt-6 space-y-2">
      <Bar className="h-4 w-full max-w-xl" />
      <Bar className="h-4 w-4/5 max-w-lg" />
    </div>

    <div className="mt-7 flex items-center justify-between border-y border-border py-4">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-muted" />
        <Bar className="h-4 w-32" />
      </div>
      <Bar className="h-4 w-28" />
    </div>

    <div className="mt-10 grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <div className="aspect-[4/3] rounded-lg bg-muted" />
      </div>
      <div className="space-y-4 lg:col-span-4">
        <div className="h-40 rounded-lg bg-muted" />
        <div className="h-52 rounded-lg bg-muted" />
      </div>
    </div>
  </div>
);
