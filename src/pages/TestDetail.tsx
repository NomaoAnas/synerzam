import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { CommentSection } from '@/components/CommentSection';
import { SubscribeButton } from '@/components/SubscribeButton';
import { useTestStore } from '@/store/testStore';
import { useAuthStore } from '@/store/authStore';
import { trackView } from '@/services/viewService';
import { trackTestParticipation } from '@/services/testParticipationService';
import { testAttemptsService } from '@/services/testAttemptsService';
import {
  ArrowLeft,
  Clock,
  HelpCircle,
  Lock,
  Globe,
  CheckCircle,
  XCircle,
  Trophy,
  Flag,
} from 'lucide-react';
import { toast } from 'sonner';

const TestDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const { tests, fetchPublicTests, incrementParticipantCount, incrementRestartCount, incrementViewCount } = useTestStore();
  const test = tests.find((t) => t.id === id);

  useEffect(() => {
    if (tests.length === 0) {
      fetchPublicTests();
    }
  }, [tests.length, fetchPublicTests]);

  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [hasViewed, setHasViewed] = useState(false);
  const [testStarted, setTestStarted] = useState(false);
  const [testFinished, setTestFinished] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [hasAttempted, setHasAttempted] = useState(false);

  // Track view once per session
  useEffect(() => {
    if (test && !hasViewed && id) {
      trackView('test', id, test.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
      incrementViewCount(id);
      setHasViewed(true);
    }
  }, [test, hasViewed, id, user, incrementViewCount]);

  // Timer countdown
  useEffect(() => {
    if (!testStarted || testFinished || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          clearInterval(timer);
          // Auto-submit when time expires
          toast.warning('Temps écoulé ! Le test est automatiquement soumis.');
          setTestFinished(true);
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [testStarted, testFinished, timeLeft]);

  if (!test) {
    return (
      <PageWrapper withWhiteContainer>
        <div className="text-center py-20">
          <HelpCircle className="mx-auto h-16 w-16 text-muted-foreground/50 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Test non trouvé</h1>
          <p className="text-muted-foreground mb-6">
            Le test demandé n'existe pas ou n'est pas accessible.
          </p>
          <Button asChild>
            <Link to="/tests">Retour aux tests</Link>
          </Button>
        </div>
      </PageWrapper>
    );
  }

  const isPrivate = test.visibility === 'private';
  const canAccess = !isPrivate || hasAccess;
  const totalPoints = test.questions.reduce((sum, q) => sum + q.points, 0);

  const handleCodeSubmit = (code: string) => {
    if (code === test.invitationCode) {
      setHasAccess(true);
      setShowCodeModal(false);
      toast.success('Accès autorisé !');
    } else {
      toast.error('Code incorrect');
    }
  };

  const startTest = () => {
    // Only require authentication for private tests
    if (isPrivate && !isAuthenticated) {
      toast.error('Veuillez vous connecter pour passer ce test privé');
      navigate('/login');
      return;
    }
    
    // Track test participation with session, IP, location, device info
    if (id && test) {
      trackTestParticipation(id, test.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
    }
    
    setAnswers(new Array(test.questions.length).fill(null));
    setTimeLeft(test.duration * 60);
    setTestStarted(true);
  };

  const handleAnswerSelect = (questionIndex: number, answerIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[questionIndex] = answerIndex;
    setAnswers(newAnswers);
  };

  const finishTest = async () => {
    setTestFinished(true);
    
    // Enregistrer l'essai avec les nouveaux services
    if (id && test && user?.id) {
      try {
        const score = calculateScore();
        const duration = Math.floor((test.duration * 60 - timeLeft) / 60); // durée en minutes
        
        // Convertir les réponses en tableau 2D pour compatibilité avec le service
        const answersArray = answers.map(answer => answer !== null ? [answer] : []);
        
        await testAttemptsService.recordTestAttempt(
          id,
          test.title,
          user.id,
          `${user.firstName} ${user.lastName}`,
          score,
          totalPoints,
          answersArray,
          user.avatar,
          duration
        );
      } catch (error) {
        console.error('Error recording test attempt:', error);
        // Ne pas bloquer l'affichage des résultats même en cas d'erreur
      }
    }
  };

  const calculateScore = () => {
    let score = 0;
    test.questions.forEach((q, index) => {
      // For single-answer: check if answer is in correctAnswers
      // Unanswered questions (null) are marked as incorrect
      if (answers[index] !== null && q.correctAnswers.includes(answers[index])) {
        score += q.points;
      }
    });
    return score;
  };

  // Test Results View
  if (testFinished) {
    const score = calculateScore();
    const percentage = Math.round((score / totalPoints) * 100);

    return (
      <PageWrapper withWhiteContainer>
        <div className="max-w-3xl mx-auto">
          <Card className="shadow-card">
            <CardContent className="pt-8 text-center">
            <div className="mb-6">
              <div className="inline-flex h-20 w-20 items-center justify-center rounded-full gradient-primary mb-4">
                <Trophy className="h-10 w-10 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold">Test terminé !</h1>
            </div>

            <div className="mb-8">
              <div className="text-5xl font-bold text-primary mb-2">
                {score} / {totalPoints}
              </div>
              <p className="text-muted-foreground">{percentage}% de bonnes réponses</p>
              <Progress value={percentage} className="mt-4 h-3" />
            </div>

            <div className="space-y-4 text-left mb-8">
              <h2 className="font-semibold text-lg">Récapitulatif des réponses</h2>
              {test.questions.map((q, index) => {
                const isCorrect = q.correctAnswers.includes(answers[index]);
                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-lg border ${
                      isCorrect ? 'border-success/30 bg-success/5' : 'border-destructive/30 bg-destructive/5'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {isCorrect ? (
                        <CheckCircle className="h-5 w-5 text-success shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium">{q.question}</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Votre réponse : {answers[index] !== null ? q.options[answers[index]] : 'Non répondu'}
                        </p>
                        {!isCorrect && q.correctAnswers.length > 0 && (
                          <p className="text-sm text-success mt-1">
                            Bonne réponse : {q.options[q.correctAnswers[0]]}
                          </p>
                        )}
                      </div>
                      <Badge variant="outline">{q.points} pts</Badge>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-4 justify-center">
              <Button variant="outline" asChild>
                <Link to="/tests">Retour aux tests</Link>
              </Button>
              <Button 
                onClick={() => {
                  setTestStarted(false);
                  setTestFinished(false);
                  setAnswers([]);
                  setCurrentQuestion(0);
                }} 
                className="gradient-primary"
              >
                Recommencer
              </Button>
              {user?.id && (
                <Button 
                  variant="outline"
                  onClick={() => navigate('/dashboard?section=passed-tests')}
                  className="border-violet-600 text-violet-600 hover:bg-violet-50"
                >
                  Voir mes tests
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
        </div>
      </PageWrapper>
    );
  }

  // Test Taking View
  if (testStarted && canAccess) {
    const question = test.questions[currentQuestion];
    const progress = ((currentQuestion + 1) / test.questions.length) * 100;

    return (
      <PageWrapper withWhiteContainer>
        <div className="max-w-3xl mx-auto">
          <Card className="shadow-card">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">{test.title}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Question {currentQuestion + 1} sur {test.questions.length}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}</span>
                </div>
              </div>
              <Progress value={progress} className="mt-4" />
            </CardHeader>
            <CardContent className="pt-6">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium">{question.question}</h2>
                <Badge variant="outline">{question.points} points</Badge>
              </div>

              <RadioGroup
                value={answers[currentQuestion]?.toString()}
                onValueChange={(value) => handleAnswerSelect(currentQuestion, parseInt(value))}
                className="space-y-3"
              >
                {question.options.map((option, index) => (
                  <div
                    key={index}
                    className={`flex items-center space-x-3 p-4 rounded-lg border transition-colors cursor-pointer ${
                      answers[currentQuestion] === index
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => handleAnswerSelect(currentQuestion, index)}
                  >
                    <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                    <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                      {option}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setCurrentQuestion(currentQuestion - 1)}
                disabled={currentQuestion === 0}
              >
                Précédent
              </Button>

              {currentQuestion < test.questions.length - 1 ? (
                <Button
                  onClick={() => setCurrentQuestion(currentQuestion + 1)}
                  className="gradient-primary"
                >
                  Suivant
                </Button>
              ) : (
                <Button onClick={finishTest} className="gradient-secondary">
                  Terminer le test
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
        </div>
      </PageWrapper>
    );
  }

  // Test Info View
  return (
    <PageWrapper withWhiteContainer> n
      <div>
        <Button variant="ghost" asChild className="mb-6">
          <Link to="/tests" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Retour aux tests
          </Link>
        </Button>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <Badge variant="outline">{test.discipline}</Badge>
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

              <h1 className="text-2xl md:text-3xl font-bold font-display mb-4">
                {test.title}
              </h1>

              <p className="text-muted-foreground mb-6">{test.description}</p>

              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-6">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>{test.duration} minutes</span>
                </div>
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4" />
                  <span>{test.questions.length} questions</span>
                </div>
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4" />
                  <span>{totalPoints} points</span>
                </div>
              </div>

              {canAccess ? (
                <Button onClick={startTest} size="lg" className="gradient-primary">
                  Commencer le test
                </Button>
              ) : (
                <Button onClick={() => setShowCodeModal(true)} size="lg" className="gradient-secondary">
                  <Lock className="h-4 w-4 mr-2" />
                  Entrer le code d'accès
                </Button>
              )}
            </CardContent>
          </Card>
          <CommentSection contentType="test" contentId={test.id} />
        </div>

        {/* Teacher Info */}
        <div>
          <Card className="shadow-soft">
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Créé par</h3>
              <Link to={`/profile/${test.teacherId}`} className="flex items-center gap-3 group">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={test.teacherAvatar} alt={test.teacherName} />
                  <AvatarFallback className="gradient-primary text-primary-foreground">
                    {test.teacherName.split(' ').map((n) => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium group-hover:text-primary transition-colors">
                    {test.teacherName}
                  </p>
                  <p className="text-sm text-muted-foreground">Enseignant</p>
                </div>
              </Link>

              <div className="mt-6 pt-6 border-t">
                <p className="text-sm text-muted-foreground mb-4">
                  Publié le{' '}
                  {new Date(test.createdAt).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
                
                <SubscribeButton
                  targetUserId={test.teacherId}
                  targetUserName={test.teacherName}
                  showCount={true}
                />
              </div>
              
              {/* Bouton de signalement */}
              <div className="mt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowReportModal(true)}
                  className="w-full text-muted-foreground hover:text-orange-600"
                >
                  <Flag className="h-4 w-4 mr-2" />
                  Signaler ce test
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <InvitationCodeModal
        isOpen={showCodeModal}
        onClose={() => setShowCodeModal(false)}
        onSubmit={handleCodeSubmit}
        contentTitle={test.title}
      />
      
      <ReportModal
        open={showReportModal}
        onOpenChange={setShowReportModal}
        contentType="test"
        contentId={test.id}
        contentTitle={test.title}
      />
      </div>
    </PageWrapper>
  );
};

export default TestDetail;
