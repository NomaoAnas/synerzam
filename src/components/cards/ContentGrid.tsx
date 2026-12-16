import { ReactNode, useMemo } from 'react';
import { BookOpen, FileEdit } from 'lucide-react';
import { CourseCard } from './CourseCard';
import { ExerciseCard } from './ExerciseCard';
import { DOCUMENT_GRID, type GridDensity } from './grid';
import { ContentGridSkeleton } from '@/components/common/ContentCardSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { useContentStats, type ContentStatsMap } from '@/hooks/useContentStats';
import type { Course, Exercise } from '@/types';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
type CourseGrid = { kind: 'course'; items: Course[] };
type ExerciseGrid = { kind: 'exercise'; items: Exercise[] };

type ContentGridProps = (CourseGrid | ExerciseGrid) & {
  loading?: boolean;
  /** Nombre de squelettes pendant le chargement. */
  skeletonCount?: number;
  /** `sidebar` quand la grille partage la largeur avec une colonne de filtres. */
  density?: GridDensity;
  /**
   * Compteurs déjà chargés par la page — les pages qui trient par consultation
   * en ont besoin de leur côté ; les fournir ici évite de les relire.
   */
  stats?: ContentStatsMap;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  className?: string;
};

/**
 * Grille de documents.
 *
 * Centralise les trois états d'une liste — chargement, vide, garni — et
 * regroupe la lecture des compteurs pour toute la page.
 */
export const ContentGrid = (props: ContentGridProps) => {
  const {
    loading,
    skeletonCount = 12,
    density = 'wide',
    emptyTitle,
    emptyDescription,
    emptyAction,
    className,
  } = props;

  // Si la page a déjà les compteurs, ne rien redemander.
  const ids = useMemo(
    () => (props.stats ? [] : props.items.map((item) => item.id)),
    [props.items, props.stats],
  );
  const fetched = useContentStats(props.kind === 'course' ? 'courseStatistics' : 'exerciseStatistics', ids);
  const stats = props.stats ?? fetched;

  if (loading) return <ContentGridSkeleton count={skeletonCount} density={density} />;

  if (props.items.length === 0) {
    return (
      <EmptyState
        icon={props.kind === 'course' ? BookOpen : FileEdit}
        title={emptyTitle ?? t('Aucun document pour le moment')}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className={cn(DOCUMENT_GRID[density], className)}>
      {props.kind === 'course'
        ? props.items.map((course) => <CourseCard key={course.id} course={course} stats={stats[course.id]} />)
        : props.items.map((exercise) => (
            <ExerciseCard key={exercise.id} exercise={exercise} stats={stats[exercise.id]} />
          ))}
    </div>
  );
};
