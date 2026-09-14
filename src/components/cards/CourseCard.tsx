import { Library } from 'lucide-react';
import { ContentCard } from './ContentCard';
import { resolveThumbnail } from '@/lib/thumbnails';
import { bookLabel, coursePath, isBook } from '@/lib/books';
import type { Course } from '@/types';
import type { ContentStats } from '@/hooks/useContentStats';

interface CourseCardProps {
  course: Course;
  stats?: ContentStats;
}

/** Un cours ou un ouvrage : l'ouvrage porte son type en badge. */
export const CourseCard = ({ course, stats }: CourseCardProps) => {
  const book = isBook(course);
  return (
    <ContentCard
      to={coursePath(course)}
      title={course.title}
      discipline={course.discipline}
      fileType={course.typeFile}
      thumbnail={resolveThumbnail(course)}
      authorName={book && course.book?.author ? course.book.author : course.teacherName}
      isPrivate={course.visibility === 'private'}
      examLabel={book ? bookLabel(course.book) : undefined}
      badgeIcon={book ? Library : undefined}
      stats={stats}
    />
  );
};
