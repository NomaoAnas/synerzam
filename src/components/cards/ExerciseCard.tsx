import { Link } from 'react-router-dom';
import { Exercise } from '@/types';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { FileText, Video, Link as LinkIcon, File, Lock, Globe, CheckCircle } from 'lucide-react';

interface ExerciseCardProps {
  exercise: Exercise;
}

const contentTypeIcons: Record<string, any> = {
  pdf: FileText,
  document: File,
  video: Video,
  link: LinkIcon,
  image: FileText,
  audio: FileText,
};

export const ExerciseCard = ({ exercise }: ExerciseCardProps) => {
  const ContentIcon = contentTypeIcons[exercise.typeFile || 'document'] || FileText;

  return (
    <Link to={`/exercises/${exercise.id}`}>
      <Card className="group border-border/50 bg-card h-full overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent">
              <ContentIcon className="h-6 w-6 text-accent-foreground" />
            </div>
            <div className="flex gap-2">
              {exercise.visibility === 'public' ? (
                <Badge className="badge-public">
                  <Globe className="mr-1 h-3 w-3" />
                  Public
                </Badge>
              ) : (
                <Badge className="badge-private">
                  <Lock className="mr-1 h-3 w-3" />
                  Privé
                </Badge>
              )}
            </div>
          </div>

          <div className="mt-4">
            {exercise.discipline && (
              <Badge variant="outline" className="mb-2 text-xs">
                {exercise.discipline}
              </Badge>
            )}
            <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {exercise.title}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
              {exercise.description}
            </p>
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm">
            {exercise.hasCorrection ? (
              <div className="flex items-center gap-2 text-success">
                <CheckCircle className="h-4 w-4" />
                <span>
                  {exercise.correctionIncluded 
                    ? 'Correction incluse' 
                    : 'Correction séparée'}
                </span>
              </div>
            ) : (
              <span className="text-muted-foreground">Pas de correction</span>
            )}
          </div>
        </CardContent>

        <CardFooter className="px-5 py-4 border-t border-border/50 flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-2">
            <Avatar className="h-7 w-7">
              <AvatarImage src={exercise.teacherAvatar} alt={exercise.teacherName} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                {exercise.teacherName.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground">{exercise.teacherName}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {new Date(exercise.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
};
