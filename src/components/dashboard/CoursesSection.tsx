import { useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentTable } from '@/components/dashboard/ContentTable';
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

export function CoursesSection({ courses, loading, stats, onPublishCourse, onChanged }: CoursesSectionProps) {
  const { deleteCourse } = useCourseStore();
  const [editing, setEditing] = useState<Course | null>(null);

  return (
    <section>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl">Mes cours</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {courses.length} {courses.length > 1 ? 'cours publiés' : 'cours publié'}
          </p>
        </div>
        <Button onClick={onPublishCourse}>
          <Plus className="h-4 w-4" aria-hidden />
          Nouveau cours
        </Button>
      </div>

      <ContentTable<Course>
        items={courses}
        loading={loading}
        stats={stats}
        hrefBase="/courses"
        emptyIcon={BookOpen}
        emptyTitle="Vous n'avez pas encore publié de cours"
        emptyDescription="Déposez un support de leçon, une synthèse ou une fiche de révision : il apparaîtra dans la bibliothèque."
        emptyAction={<Button onClick={onPublishCourse}>Publier mon premier cours</Button>}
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
