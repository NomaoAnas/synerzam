import { useState } from 'react';
import { FileEdit, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StudioDocumentGrid } from '@/components/studio/StudioDocumentGrid';
import { EditExerciseModal } from '@/components/modals/EditExerciseModal';
import { useExerciseStore } from '@/store/exerciseStore';
import { examLabel, exercisePath } from '@/lib/exams';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import type { Exercise } from '@/types';

interface ExercisesSectionProps {
  exercises: Exercise[];
  loading: boolean;
  stats: ContentStatsMap;
  onPublishExercise: () => void;
  onChanged: () => void;
  /** Exercices ou sujets : même liste, textes adaptés. */
  variant?: 'exercise' | 'exam';
  /** Masque le filtre de diffusion (bibliothèque personnelle). */
  hideVisibilityFilter?: boolean;
}

const COPY = {
  exercise: {
    label: 'Mes exercices',
    icon: FileEdit,
    search: 'Rechercher dans mes exercices',
    emptyTitle: "Vous n'avez pas encore publié d'exercice",
    emptyDescription: 'Un énoncé accompagné de sa correction est le document le plus recherché sur le site.',
    emptyAction: 'Publier mon premier exercice',
    deleteWarning:
      "L'exercice, sa correction et ses statistiques seront définitivement supprimés. Cette action est irréversible.",
  },
  exam: {
    label: 'Mes sujets',
    icon: GraduationCap,
    search: 'Rechercher dans mes sujets',
    emptyTitle: "Vous n'avez pas encore publié de sujet",
    emptyDescription:
      "Devoirs, interrogations, examens, concours, bac : les sujets des années passées, avec leur corrigé, sont parmi les documents les plus utiles avant une épreuve.",
    emptyAction: 'Publier mon premier sujet',
    deleteWarning:
      'Le sujet, son corrigé et ses statistiques seront définitivement supprimés. Cette action est irréversible.',
  },
};

/** Studio — les exercices (ou les sujets) de l'auteur, en cartes. */
export function ExercisesSection({
  exercises,
  loading,
  stats,
  onPublishExercise,
  onChanged,
  variant = 'exercise',
  hideVisibilityFilter = false,
}: ExercisesSectionProps) {
  const { deleteExercise } = useExerciseStore();
  const [editing, setEditing] = useState<Exercise | null>(null);
  const copy = COPY[variant];

  return (
    <section aria-label={copy.label}>
      <StudioDocumentGrid<Exercise>
        items={exercises}
        loading={loading}
        stats={stats}
        hrefFor={exercisePath}
        examLabelFor={variant === 'exam' ? (exercise) => examLabel(exercise.exam) : undefined}
        searchPlaceholder={copy.search}
        emptyIcon={copy.icon}
        emptyTitle={copy.emptyTitle}
        emptyDescription={copy.emptyDescription}
        emptyAction={
          <Button onClick={onPublishExercise} className="rounded-full">
            {copy.emptyAction}
          </Button>
        }
        onEdit={setEditing}
        onDelete={async (exercise) => {
          await deleteExercise(exercise.id);
          onChanged();
        }}
        deleteWarning={copy.deleteWarning}
        showVisibilityFilter={!hideVisibilityFilter}
      />

      {editing && (
        <EditExerciseModal
          open
          onOpenChange={(open) => !open && setEditing(null)}
          exercise={editing}
          onSuccess={() => {
            setEditing(null);
            onChanged();
          }}
        />
      )}
    </section>
  );
}
