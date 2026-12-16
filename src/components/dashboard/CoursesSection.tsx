import { useState } from 'react';
import { BookOpen, Library } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StudioDocumentGrid } from '@/components/studio/StudioDocumentGrid';
import { EditCourseModal } from '@/components/modals/EditCourseModal';
import { useCourseStore } from '@/store/courseStore';
import { bookLabel, coursePath, isBook } from '@/lib/books';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import type { Course } from '@/types';

import { t } from '@/i18n';
interface CoursesSectionProps {
  courses: Course[];
  loading: boolean;
  stats: ContentStatsMap;
  onPublishCourse: () => void;
  onChanged: () => void;
  /** Les ouvrages vivent avec les cours ; seul le vocabulaire change. */
  variant?: 'course' | 'book';
}

const COPY = {
  course: {
    get label() { return t('Mes cours'); },
    search: 'Rechercher dans mes cours',
    get emptyTitle() { return t('Vous n\'avez pas encore publié de cours'); },
    get emptyDescription() { return t('Déposez un support de leçon, une synthèse ou une fiche de révision : il apparaîtra dans la bibliothèque.'); },
    get emptyAction() { return t('Publier mon premier cours'); },
    get deleteWarning() { return t('Le cours et ses statistiques seront définitivement supprimés. Cette action est irréversible.'); },
  },
  book: {
    get label() { return t('Mes ouvrages'); },
    search: 'Rechercher dans mes ouvrages',
    get emptyTitle() { return t('Vous n\'avez pas encore d\'ouvrage'); },
    get emptyDescription() { return t('Livres, dictionnaires, mémoires, lettres types : partagez ceux que vous avez le droit de diffuser.'); },
    get emptyAction() { return t('Ajouter mon premier ouvrage'); },
    get deleteWarning() { return t('L\'ouvrage et ses statistiques seront définitivement supprimés. Cette action est irréversible.'); },
  },
};

/** Studio — les cours, ou les ouvrages, de l'auteur, en cartes. */
export function CoursesSection({
  courses,
  loading,
  stats,
  onPublishCourse,
  onChanged,
  variant = 'course',
}: CoursesSectionProps) {
  const { deleteCourse } = useCourseStore();
  const [editing, setEditing] = useState<Course | null>(null);
  const copy = COPY[variant];

  return (
    <section aria-label={copy.label}>
      <StudioDocumentGrid<Course>
        items={courses}
        loading={loading}
        stats={stats}
        hrefFor={coursePath}
        examLabelFor={(course) => (isBook(course) ? bookLabel(course.book) : undefined)}
        searchPlaceholder={t(copy.search)}
        emptyIcon={variant === 'book' ? Library : BookOpen}
        emptyTitle={copy.emptyTitle}
        emptyDescription={copy.emptyDescription}
        emptyAction={
          <Button onClick={onPublishCourse} className="rounded-full">
            {copy.emptyAction}
          </Button>
        }
        onEdit={setEditing}
        onDelete={async (course) => {
          await deleteCourse(course.id, course.teacherId);
          onChanged();
        }}
        deleteWarning={copy.deleteWarning}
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
