import { ContentCard } from './ContentCard';
import { resolveThumbnail } from '@/lib/thumbnails';
import type { Exercise } from '@/types';
import type { ContentStats } from '@/hooks/useContentStats';

interface ExerciseCardProps {
  exercise: Exercise;
  stats?: ContentStats;
}

export const ExerciseCard = ({ exercise, stats }: ExerciseCardProps) => (
  <ContentCard
    to={`/exercises/${exercise.id}`}
    title={exercise.title}
    discipline={exercise.discipline}
    fileType={exercise.typeFile}
    thumbnail={resolveThumbnail(exercise)}
    authorName={exercise.teacherName}
    isPrivate={exercise.visibility === 'private'}
    hasCorrection={exercise.hasCorrection}
    stats={stats}
  />
);
