import { Link } from 'react-router-dom';
import { Exercise } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { FileText, Video, Link as LinkIcon, File, Lock, CheckCircle, XCircle, Sparkles } from 'lucide-react';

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
    <Link to={`/exercises/${exercise.id}`} className="group block h-full">
      <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-shadow duration-300 h-full bg-white dark:bg-gray-900">
        {/* Top decorative line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-blue-600" />
        
        {/* Correction status indicator */}
        {exercise.hasCorrection && (
          <div className="absolute top-4 right-4 z-10">
            <div className="flex items-center gap-1 bg-green-600 text-white px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
              <CheckCircle className="h-3 w-3" />
              Corrigé
            </div>
          </div>
        )}
        
        <CardContent className="relative p-6 flex flex-col h-full">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-100 backdrop-blur-sm border border-blue-200/50 shadow-md">
              <ContentIcon className="h-7 w-7 text-blue-600" />
            </div>
            
            {!exercise.visibility || exercise.visibility === 'public' ? (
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
          {exercise.discipline && (
            <Badge className="mb-3 w-fit bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200 transition-colors">
              {exercise.discipline}
            </Badge>
          )}
          
          {/* Titre */}
          <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100 line-clamp-2 mb-2 group-hover:text-blue-600 transition-colors duration-300 leading-tight">
            {exercise.title}
          </h3>
          
          {/* Description */}
          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-4 flex-grow">
            {exercise.description}
          </p>

          {/* Correction status */}
          <div className="mb-4 pt-3 border-t border-gray-200/50">
            {exercise.hasCorrection ? (
              <div className="flex items-center gap-2 px-3 py-2 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                <span className="text-sm font-medium text-green-700 dark:text-green-300">
                  {exercise.correctionIncluded 
                    ? 'Correction incluse' 
                    : 'Correction séparée'}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
                <XCircle className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-500 dark:text-gray-400">Pas de correction</span>
              </div>
            )}
          </div>
          
          {/* Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-200/50">
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8 ring-2 ring-blue-200 ring-offset-2">
                <AvatarImage src={exercise.teacherAvatar} alt={exercise.teacherName} />
                <AvatarFallback className="bg-blue-600 text-white text-xs font-semibold">
                  {exercise.teacherName.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{exercise.teacherName}</span>
            </div>
            <span className="text-xs text-gray-500 font-medium">
              {new Date(exercise.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};
