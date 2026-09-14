import { ContentCard } from './ContentCard';
import { resolveThumbnail } from '@/lib/thumbnails';
import { examLabel, exercisePath, isExam } from '@/lib/exams';
import type { Exercise } from '@/types';
import type { ContentStats } from '@/hooks/useContentStats';

interface ExerciseCardProps {
  exercise: Exercise;
  stats?: ContentStats;
}

/** Exercice ou sujet d'examen : même carte, le sujet porte en plus le nom de l'épreuve. */
export const ExerciseCard = ({ exercise, stats }: ExerciseCardProps) => (
  <ContentCard
    to={exercisePath(exercise)}
    title={exercise.title}
    discipline={exercise.discipline}
    fileType={exercise.typeFile}
    thumbnail={resolveThumbnail(exercise)}
    authorName={exercise.teacherName}
    isPrivate={exercise.visibility === 'private'}
    hasCorrection={exercise.hasCorrection}
    examLabel={isExam(exercise) ? examLabel(exercise.exam) : undefined}
    stats={stats}
  />
);
