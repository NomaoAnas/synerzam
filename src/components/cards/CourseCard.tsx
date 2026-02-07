import { Link } from 'react-router-dom';
import { Course } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { FileText, Video, Link as LinkIcon, File, Lock, Sparkles, Eye, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { statisticsService } from '@/services/statisticsService';
import type { CourseStatistics } from '@/types';

interface CourseCardProps {
  course: Course;
}

const contentTypeIcons: Record<string, any> = {
  pdf: FileText,
  document: File,
  video: Video,
  link: LinkIcon,
  image: FileText,
  audio: FileText,
};

const contentTypeColors: Record<string, string> = {
  pdf: 'from-red-500/20 to-red-600/20',
  document: 'from-blue-500/20 to-blue-600/20',
  video: 'from-purple-500/20 to-purple-600/20',
  link: 'from-cyan-500/20 to-cyan-600/20',
  image: 'from-green-500/20 to-green-600/20',
  audio: 'from-orange-500/20 to-orange-600/20',
};

export const CourseCard = ({ course }: CourseCardProps) => {
  const ContentIcon = contentTypeIcons[course.typeFile || 'document'] || FileText;
  const gradientColor = contentTypeColors[course.typeFile || 'document'] || 'from-gray-500/20 to-gray-600/20';
  const [stats, setStats] = useState<CourseStatistics | null>(null);

  useEffect(() => {
    statisticsService.getCourseStatistics(course.id).then(setStats);
  }, [course.id]);

  return (
    <Link to={`/courses/${course.id}`} className="group block h-full">
      <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-shadow duration-300 h-full bg-white dark:bg-gray-900">
        {/* Top decorative line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-purple-600" />
        
        <CardContent className="relative p-6 flex flex-col h-full">
          {/* Header avec icon */}
          <div className="flex items-start justify-between mb-4">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${gradientColor} backdrop-blur-sm border border-purple-200/50 shadow-md`}>
              <ContentIcon className="h-7 w-7 text-purple-600" />
            </div>
            
            {!course.visibility || course.visibility === 'public' ? (
              <Badge className="bg-green-600 text-white border-0 shadow-sm">
                <Sparkles className="mr-1 h-3 w-3" />
                Public
              </Badge>
            ) : (
              <Badge className="bg-orange-600 text-white border-0 shadow-sm">
                <Lock className="mr-1 h-3 w-3" />
                Privé
              </Badge>
            )}
          </div>

          {/* Discipline badge */}
          {course.discipline && (
            <Badge className="mb-3 w-fit bg-purple-100 text-purple-700 border-purple-200 hover:bg-purple-200 transition-colors">
              {course.discipline}
            </Badge>
          )}
          
          {/* Titre */}
          <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100 line-clamp-2 mb-2 group-hover:text-purple-600 transition-colors duration-300 leading-tight">
            {course.title}
          </h3>
          
          {/* Description */}
          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-4 flex-grow">
            {course.description}
          </p>

          {/* Stats */}
          <div className="flex items-center gap-4 text-xs text-gray-500 mb-4 pt-3 border-t border-gray-200/50">
            <div className="flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              <span>{stats?.viewsCount || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <Heart className="h-3.5 w-3.5" />
              <span>{stats?.likeCount || 0}</span>
            </div>
          </div>
          
          {/* Footer avec avatar */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-200/50">
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8 ring-2 ring-purple-200 ring-offset-2">
                <AvatarImage src={course.teacherAvatar} alt={course.teacherName} />
                <AvatarFallback className="bg-purple-600 text-white text-xs font-semibold">
                  {course.teacherName.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{course.teacherName}</span>
            </div>
            <span className="text-xs text-gray-500 font-medium">
              {new Date(course.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};
