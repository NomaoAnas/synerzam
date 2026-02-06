import { Link } from 'react-router-dom';
import { Test } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Lock, Clock, HelpCircle, Trophy, Sparkles, Zap } from 'lucide-react';

interface TestCardProps {
  test: Test;
}

export const TestCard = ({ test }: TestCardProps) => {
  const totalPoints = test.questions.reduce((sum, q) => sum + q.points, 0);

  return (
    <Link to={`/tests/${test.id}`} className="group block h-full">
      <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-shadow duration-300 h-full bg-white dark:bg-gray-900">
        {/* Top decorative line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-amber-600" />
        
        <CardContent className="relative p-6 flex flex-col h-full">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-100 backdrop-blur-sm border border-amber-200/50 shadow-md">
                <HelpCircle className="h-7 w-7 text-amber-600" />
              </div>
              {/* Points badge déplacé à gauche */}
              <div className="flex items-center gap-1 bg-amber-600 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg">
                <Trophy className="h-3.5 w-3.5" />
                {totalPoints} pts
              </div>
            </div>
            
            {/* Visibility badge à droite */}
            {!test.visibility || test.visibility === 'public' ? (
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
          {test.discipline && (
            <Badge className="mb-3 w-fit bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200 transition-colors">
              {test.discipline}
            </Badge>
          )}
          
          {/* Titre */}
          <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100 line-clamp-2 mb-2 group-hover:text-amber-600 transition-colors duration-300 leading-tight">
            {test.title}
          </h3>
          
          {/* Description */}
          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-4 flex-grow">
            {test.description}
          </p>

          {/* Test info cards */}
          <div className="grid grid-cols-2 gap-2 mb-4 pt-3 border-t border-gray-200/50">
            <div className="flex items-center gap-2 px-3 py-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">{test.duration} min</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
              <Zap className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              <span className="text-sm font-semibold text-purple-700 dark:text-purple-300">{test.questions.length} questions</span>
            </div>
          </div>
          
          {/* Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-200/50">
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8 ring-2 ring-amber-200 ring-offset-2">
                <AvatarImage src={test.teacherAvatar} alt={test.teacherName} />
                <AvatarFallback className="bg-amber-600 text-white text-xs font-semibold">
                  {test.teacherName.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{test.teacherName}</span>
            </div>
            <span className="text-xs text-gray-500 font-medium">
              {new Date(test.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};
