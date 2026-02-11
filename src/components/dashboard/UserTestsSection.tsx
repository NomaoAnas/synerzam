import { useEffect, useState } from 'react';
import { testAttemptsService } from '@/services/testAttemptsService';
import { UserTestSummary, TestAttempt } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Trophy, 
  TrendingUp, 
  Clock, 
  ChevronDown, 
  ChevronUp,
  Calendar,
  Target,
  BarChart3
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

interface UserTestsSectionProps {
  userId: string;
}

export function UserTestsSection({ userId }: UserTestsSectionProps) {
  const [testSummaries, setTestSummaries] = useState<UserTestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedTests, setExpandedTests] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadTestSummaries();
  }, [userId]);

  const loadTestSummaries = async () => {
    try {
      setLoading(true);
      const summaries = await testAttemptsService.getUserTestSummaries(userId);
      setTestSummaries(summaries);
    } catch (error) {
      console.error('Error loading test summaries:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleTestExpanded = (testId: string) => {
    setExpandedTests(prev => {
      const newSet = new Set(prev);
      if (newSet.has(testId)) {
        newSet.delete(testId);
      } else {
        newSet.add(testId);
      }
      return newSet;
    });
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-600';
    if (percentage >= 60) return 'text-blue-600';
    if (percentage >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (percentage: number): "default" | "secondary" | "destructive" | "outline" => {
    if (percentage >= 80) return 'default';
    if (percentage >= 60) return 'secondary';
    return 'destructive';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600"></div>
      </div>
    );
  }

  if (testSummaries.length === 0) {
    return (
      <Card className="border-violet-200">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <BarChart3 className="h-16 w-16 text-violet-300 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            Aucun test passé
          </h3>
          <p className="text-gray-600 text-center max-w-md">
            Vous n'avez pas encore passé de test. Explorez les tests disponibles pour commencer !
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Mes Tests Passés</h2>
          <p className="text-gray-600 mt-1">
            Historique de vos {testSummaries.length} test{testSummaries.length > 1 ? 's' : ''} passé{testSummaries.length > 1 ? 's' : ''}
          </p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-2">
          <Trophy className="h-5 w-5 mr-2 text-yellow-500" />
          {testSummaries.length} Test{testSummaries.length > 1 ? 's' : ''}
        </Badge>
      </div>

      <div className="grid gap-4">
        {testSummaries.map((summary) => {
          const isExpanded = expandedTests.has(summary.testId);

          return (
            <Card key={summary.id} className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-xl text-violet-600 mb-2">
                      {summary.testTitle}
                    </CardTitle>
                    <CardDescription className="flex flex-wrap gap-3 text-sm">
                      <span className="flex items-center">
                        <Target className="h-4 w-4 mr-1" />
                        {summary.totalAttempts} essai{summary.totalAttempts > 1 ? 's' : ''}
                      </span>
                      <span className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        Dernier: {formatDistanceToNow(new Date(summary.lastAttemptDate), { 
                          addSuffix: true, 
                          locale: fr 
                        })}
                      </span>
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <div className="text-right">
                      <div className="text-xs text-gray-500 mb-1">Meilleur score</div>
                      <Badge variant={getScoreBadgeVariant(summary.bestPercentage)} className="text-lg">
                        <Trophy className="h-4 w-4 mr-1" />
                        {summary.bestPercentage}%
                      </Badge>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-500 mb-1">Dernier score</div>
                      <Badge variant="outline" className={`text-lg ${getScoreColor(summary.latestPercentage)}`}>
                        <TrendingUp className="h-4 w-4 mr-1" />
                        {summary.latestPercentage}%
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex gap-4 text-sm text-gray-600">
                    <span>
                      Score: {summary.bestScore}/{summary.totalPoints} points
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleTestExpanded(summary.testId)}
                    className="text-violet-600 hover:text-violet-700 hover:bg-violet-50"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-4 w-4 mr-1" />
                        Masquer les essais
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4 mr-1" />
                        Voir tous les essais
                      </>
                    )}
                  </Button>
                </div>

                {/* Détails des essais */}
                {isExpanded && (
                  <div className="border-t pt-4 space-y-3">
                    <h4 className="font-semibold text-gray-900 mb-3">
                      Historique des essais ({summary.attempts.length})
                    </h4>
                    {summary.attempts
                      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
                      .map((attempt, index) => (
                        <div
                          key={attempt.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-violet-100 text-violet-600 font-semibold">
                              #{attempt.attemptNumber}
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">
                                Essai {attempt.attemptNumber}
                              </div>
                              <div className="text-sm text-gray-500 flex items-center gap-2">
                                <Clock className="h-3 w-3" />
                                {new Date(attempt.completedAt).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                                {attempt.duration && (
                                  <span className="ml-2">
                                    • Durée: {attempt.duration} min
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-2xl font-bold ${getScoreColor(attempt.percentage)}`}>
                              {attempt.percentage}%
                            </div>
                            <div className="text-sm text-gray-600">
                              {attempt.score}/{attempt.totalPoints} points
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
