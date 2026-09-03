import { useState } from 'react';
import { FileEdit, Plus } from 'lucide-react';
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
}

export function ExercisesSection({
  exercises,
  loading,
  stats,
  onPublishExercise,
  onChanged,
}: ExercisesSectionProps) {
  const { deleteExercise } = useExerciseStore();
  const [editing, setEditing] = useState<Exercise | null>(null);

  return (
    <section>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl">Mes exercices</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {exercises.length} {exercises.length > 1 ? 'exercices publiés' : 'exercice publié'}
          </p>
        </div>
        <Button onClick={onPublishExercise}>
          <Plus className="h-4 w-4" aria-hidden />
          Nouvel exercice
        </Button>
      </div>

      <ContentTable<Exercise>
        items={exercises}
        loading={loading}
        stats={stats}
        hrefBase="/exercises"
        emptyIcon={FileEdit}
        emptyTitle="Vous n'avez pas encore publié d'exercice"
        emptyDescription="Un énoncé accompagné de sa correction est le document le plus recherché sur le site."
        emptyAction={<Button onClick={onPublishExercise}>Publier mon premier exercice</Button>}
        onEdit={setEditing}
        onDelete={async (exercise) => {
          await deleteExercise(exercise.id);
          onChanged();
        }}
        deleteWarning="L'exercice, sa correction et ses statistiques seront définitivement supprimés. Cette action est irréversible."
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
