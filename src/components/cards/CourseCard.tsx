import { Link } from 'react-router-dom';
import { Course } from '@/types';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { FileText, Video, Link as LinkIcon, File, Lock, Globe } from 'lucide-react';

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

export const CourseCard = ({ course }: CourseCardProps) => {
  const ContentIcon = contentTypeIcons[course.typeFile || 'document'] || FileText;

  return (
    <Link to={`/courses/${course.id}`}>
      <Card className="group overflow-hidden border-border/50 bg-card h-full">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="secondary" className="text-xs">
              <ContentIcon className="mr-1 h-3 w-3" />
              {course.typeFile?.toUpperCase() || 'DOCUMENT'}
            </Badge>
            {course.visibility === 'public' ? (
              <Badge className="badge-public text-xs">
                <Globe className="mr-1 h-3 w-3" />
                Public
              </Badge>
            ) : (
              <Badge className="badge-private text-xs">
                <Lock className="mr-1 h-3 w-3" />
                Privé
              </Badge>
            )}
            {course.discipline && (
              <Badge className="gradient-primary text-primary-foreground border-0 text-xs">
                {course.discipline}
              </Badge>
            )}
          </div>
          <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {course.title}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
            {course.description}
          </p>
        </CardContent>

        <CardFooter className="p-4 pt-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar className="h-7 w-7">
              <AvatarImage src={course.teacherAvatar} alt={course.teacherName} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                {course.teacherName.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground">{course.teacherName}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {new Date(course.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
};
