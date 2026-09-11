import { useState } from 'react';
import { FileEdit, GraduationCap, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentTable } from '@/components/dashboard/ContentTable';
import { EditExerciseModal } from '@/components/modals/EditExerciseModal';
import { useExerciseStore } from '@/store/exerciseStore';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import type { Exercise } from '@/types';

interface ExercisesSectionProps {
  exercises: Exercise[];
  loading: boolean;
  stats: ContentStatsMap;
  onPublishExercise: () => void;
  onChanged: () => void;
  /** Exercices ou sujets d'examen : même liste, textes adaptés. */
  variant?: 'exercise' | 'exam';
}

const COPY = {
  exercise: {
    title: 'Mes exercices',
    one: 'exercice publié',
    many: 'exercices publiés',
    newLabel: 'Nouvel exercice',
    hrefBase: '/exercises',
    icon: FileEdit,
    emptyTitle: "Vous n'avez pas encore publié d'exercice",
    emptyDescription: 'Un énoncé accompagné de sa correction est le document le plus recherché sur le site.',
    emptyAction: 'Publier mon premier exercice',
    deleteWarning:
      "L'exercice, sa correction et ses statistiques seront définitivement supprimés. Cette action est irréversible.",
  },
  exam: {
    title: "Mes sujets d'examen",
    one: 'sujet publié',
    many: 'sujets publiés',
    newLabel: 'Nouveau sujet',
    hrefBase: '/exams',
    icon: GraduationCap,
    emptyTitle: "Vous n'avez pas encore publié de sujet d'examen",
    emptyDescription:
      "Bac, brevet, concours : les sujets des sessions passées, avec leur corrigé, sont parmi les documents les plus utiles avant une épreuve.",
    emptyAction: 'Publier mon premier sujet',
    deleteWarning:
      'Le sujet, son corrigé et ses statistiques seront définitivement supprimés. Cette action est irréversible.',
  },
};

export function ExercisesSection({
  exercises,
  loading,
  stats,
  onPublishExercise,
  onChanged,
  variant = 'exercise',
}: ExercisesSectionProps) {
  const { deleteExercise } = useExerciseStore();
  const [editing, setEditing] = useState<Exercise | null>(null);
  const copy = COPY[variant];

  return (
    <section>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl">{copy.title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {exercises.length} {exercises.length > 1 ? copy.many : copy.one}
          </p>
        </div>
        <Button onClick={onPublishExercise}>
          <Plus className="h-4 w-4" aria-hidden />
          {copy.newLabel}
        </Button>
      </div>

      <ContentTable<Exercise>
        items={exercises}
        loading={loading}
        stats={stats}
        hrefBase={copy.hrefBase}
        emptyIcon={copy.icon}
        emptyTitle={copy.emptyTitle}
        emptyDescription={copy.emptyDescription}
        emptyAction={<Button onClick={onPublishExercise}>{copy.emptyAction}</Button>}
        onEdit={setEditing}
        onDelete={async (exercise) => {
          await deleteExercise(exercise.id);
          onChanged();
        }}
        deleteWarning={copy.deleteWarning}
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
