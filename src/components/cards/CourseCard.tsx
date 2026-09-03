import { ContentCard } from './ContentCard';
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
    description={course.description}
    discipline={course.discipline}
    fileType={course.typeFile}
    coverUrl={course.mainImageUrl}
    authorName={course.teacherName}
    authorAvatar={course.teacherAvatar}
    publishedAt={course.publishedAt || course.createdAt}
    isPrivate={course.visibility === 'private'}
    stats={stats}
  />
);
