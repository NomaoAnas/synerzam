import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StudioDocumentGrid } from '@/components/studio/StudioDocumentGrid';
import { EditCourseModal } from '@/components/modals/EditCourseModal';
import { useCourseStore } from '@/store/courseStore';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import type { Course } from '@/types';

interface CoursesSectionProps {
  courses: Course[];
  loading: boolean;
  stats: ContentStatsMap;
  onPublishCourse: () => void;
  onChanged: () => void;
}

/** Studio — les cours de l'auteur, en cartes. */
export function CoursesSection({ courses, loading, stats, onPublishCourse, onChanged }: CoursesSectionProps) {
  const { deleteCourse } = useCourseStore();
  const [editing, setEditing] = useState<Course | null>(null);

  return (
    <section aria-label="Mes cours">
      <StudioDocumentGrid<Course>
        items={courses}
        loading={loading}
        stats={stats}
        hrefFor={(course) => `/courses/${course.id}`}
        searchPlaceholder="Rechercher dans mes cours"
        emptyIcon={BookOpen}
        emptyTitle="Vous n'avez pas encore publié de cours"
        emptyDescription="Déposez un support de leçon, une synthèse ou une fiche de révision : il apparaîtra dans la bibliothèque."
        emptyAction={
          <Button onClick={onPublishCourse} className="rounded-full">
            Publier mon premier cours
          </Button>
        }
        onEdit={setEditing}
        onDelete={async (course) => {
          await deleteCourse(course.id, course.teacherId);
          onChanged();
        }}
        deleteWarning="Le cours et ses statistiques seront définitivement supprimés. Cette action est irréversible."
      />

      {editing && (
        <EditCourseModal
          open
          onOpenChange={(open) => !open && setEditing(null)}
          course={editing}
          onSuccess={() => {
            setEditing(null);
            onChanged();
          }}
        />
      )}
    </section>
  );
}
