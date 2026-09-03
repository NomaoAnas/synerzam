import { ContentCard } from './ContentCard';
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
    description={exercise.description}
    discipline={exercise.discipline}
    fileType={exercise.typeFile}
    authorName={exercise.teacherName}
    authorAvatar={exercise.teacherAvatar}
    publishedAt={exercise.publishedAt || exercise.createdAt}
    isPrivate={exercise.visibility === 'private'}
    hasCorrection={exercise.hasCorrection}
    stats={stats}
  />
);
