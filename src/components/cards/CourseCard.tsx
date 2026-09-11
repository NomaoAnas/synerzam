import { ContentCard } from './ContentCard';
import { resolveThumbnail } from '@/lib/thumbnails';
import type { Course } from '@/types';
import type { ContentStats } from '@/hooks/useContentStats';

interface CourseCardProps {
  course: Course;
  stats?: ContentStats;
}

export const CourseCard = ({ course, stats }: CourseCardProps) => (
  <ContentCard
    to={`/courses/${course.id}`}
    title={course.title}
    discipline={course.discipline}
    fileType={course.typeFile}
    thumbnail={resolveThumbnail(course)}
    authorName={course.teacherName}
    isPrivate={course.visibility === 'private'}
    stats={stats}
  />
);
