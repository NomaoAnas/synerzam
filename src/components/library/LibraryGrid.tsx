import { ReactNode } from 'react';
import { Library } from 'lucide-react';
import { CourseCard } from '@/components/cards/CourseCard';
import { ExerciseCard } from '@/components/cards/ExerciseCard';
import { DOCUMENT_GRID, type GridDensity } from '@/components/cards/grid';
import { ContentGridSkeleton } from '@/components/common/ContentCardSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import type { LibraryEntry } from '@/lib/library';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
interface LibraryGridProps {
  entries: LibraryEntry[];
  /** Compteurs des deux collections, réunis par la page. */
  stats: ContentStatsMap;
  loading?: boolean;
  skeletonCount?: number;
  density?: GridDensity;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  className?: string;
}

/**
 * Grille de la bibliothèque : cours, exercices, sujets et ouvrages mêlés,
 * chacun avec la vignette de sa famille.
 */
export const LibraryGrid = ({
  entries,
  stats,
  loading,
  skeletonCount = 12,
  density = 'sidebar',
  emptyTitle,
  emptyDescription,
  emptyAction,
  className,
}: LibraryGridProps) => {
  if (loading) return <ContentGridSkeleton count={skeletonCount} density={density} />;

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={Library}
        title={emptyTitle ?? t('Aucun document pour le moment')}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className={cn(DOCUMENT_GRID[density], className)}>
      {entries.map((entry) =>
        entry.kind === 'exercise' || entry.kind === 'exam' ? (
          <ExerciseCard key={`${entry.kind}-${entry.id}`} exercise={entry.doc} stats={stats[entry.id]} />
        ) : entry.kind === 'course' || entry.kind === 'book' ? (
          <CourseCard key={`${entry.kind}-${entry.id}`} course={entry.doc} stats={stats[entry.id]} />
        ) : null,
      )}
    </div>
  );
};
