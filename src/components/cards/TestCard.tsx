import { Link } from 'react-router-dom';
import { Test } from '@/types';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Lock, Globe, Clock, HelpCircle } from 'lucide-react';

interface TestCardProps {
  test: Test;
}

export const TestCard = ({ test }: TestCardProps) => {
  const totalPoints = test.questions.reduce((sum, q) => sum + q.points, 0);

  return (
    <Link to={`/tests/${test.id}`}>
      <Card className="group border-border/50 bg-card h-full overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl gradient-secondary">
              <HelpCircle className="h-6 w-6 text-secondary-foreground" />
            </div>
            <div className="flex gap-2">
              {test.visibility === 'public' ? (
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
            {test.discipline && (
              <Badge variant="outline" className="mb-2 text-xs">
                {test.discipline}
              </Badge>
            )}
            <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {test.title}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
              {test.description}
            </p>
          </div>

          <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{test.duration} min</span>
            </div>
            <div className="flex items-center gap-1">
              <HelpCircle className="h-4 w-4" />
              <span>{test.questions.length} questions</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-medium text-primary">{totalPoints} pts</span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="px-5 py-4 border-t border-border/50 flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-2">
            <Avatar className="h-7 w-7">
              <AvatarImage src={test.teacherAvatar} alt={test.teacherName} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                {test.teacherName.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground">{test.teacherName}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {new Date(test.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
};
