import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuthStore } from '../store/authStore';
import { useTestStore } from '../store/testStore';
import { testService } from '../services/testService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Separator } from '../components/ui/separator';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Checkbox } from '../components/ui/checkbox';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Loader2, 
  GripVertical,
  HelpCircle,
  X
} from 'lucide-react';
import { Discipline, TestQuestion, QuestionType } from '../types';

const testSchema = z.object({
  title: z.string().min(3, 'Le titre doit contenir au moins 3 caractères'),
  description: z.string().min(10, 'La description doit contenir au moins 10 caractères'),
  discipline: z.string().min(1, 'Sélectionnez une discipline'),
  duration: z.number().min(1, 'La durée doit être d\'au moins 1 minute'),
  visibility: z.enum(['public', 'private']),
  invitationCode: z.string().optional(),
});

type TestFormData = z.infer<typeof testSchema>;

const disciplines: { value: Discipline; label: string }[] = [
  { value: 'mathematique', label: 'Mathématique' },
  { value: 'chimie', label: 'Chimie' },
  { value: 'physique', label: 'Physique' },
  { value: 'biologie', label: 'Biologie' },
  { value: 'histoire', label: 'Histoire' },
  { value: 'geographie', label: 'Géographie' },
  { value: 'francais', label: 'Français' },
  { value: 'anglais', label: 'Anglais' },
  { value: 'philosophie', label: 'Philosophie' },
  { value: 'informatique', label: 'Informatique' },
  { value: 'autre', label: 'Autre' },
];

interface QuestionForm {
  id: string;
  question: string;
  type: QuestionType;
  options: string[];
  correctAnswers: number[];
  points: number;
}

export default function PublishTest() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { createTest } = useTestStore();
  
  const [questions, setQuestions] = useState<QuestionForm[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TestFormData>({
    resolver: zodResolver(testSchema),
    defaultValues: {
      visibility: 'public',
      duration: 30,
    },
  });

  const visibility = watch('visibility');

  const addQuestion = () => {
    const newQuestion: QuestionForm = {
      id: testService.generateQuestionId(),
      question: '',
      type: 'single-answer',
      options: ['', ''],
      correctAnswers: [],
      points: 1,
    };
    setQuestions([...questions, newQuestion]);
  };

  const removeQuestion = (questionId: string) => {
    setQuestions(questions.filter(q => q.id !== questionId));
  };

  const updateQuestion = (questionId: string, updates: Partial<QuestionForm>) => {
    setQuestions(questions.map(q => 
      q.id === questionId ? { ...q, ...updates } : q
    ));
  };

  const addOption = (questionId: string) => {
    const question = questions.find(q => q.id === questionId);
    if (question) {
      updateQuestion(questionId, {
        options: [...question.options, '']
      });
    }
  };

  const removeOption = (questionId: string, optionIndex: number) => {
    const question = questions.find(q => q.id === questionId);
    if (question && question.options.length > 2) {
      const newOptions = question.options.filter((_, i) => i !== optionIndex);
      const newCorrectAnswers = question.correctAnswers
        .filter(i => i !== optionIndex)
        .map(i => i > optionIndex ? i - 1 : i);
      
      updateQuestion(questionId, {
        options: newOptions,
        correctAnswers: newCorrectAnswers
      });
    }
  };

  const updateOption = (questionId: string, optionIndex: number, value: string) => {
    const question = questions.find(q => q.id === questionId);
    if (question) {
      const newOptions = [...question.options];
      newOptions[optionIndex] = value;
      updateQuestion(questionId, { options: newOptions });
    }
  };

  const toggleCorrectAnswer = (questionId: string, optionIndex: number) => {
    const question = questions.find(q => q.id === questionId);
    if (!question) return;

    let newCorrectAnswers: number[];
    
    if (question.type === 'single-answer') {
      // For single answer, only one can be correct
      newCorrectAnswers = [optionIndex];
    } else {
      // For multiple choice, toggle the selection
      if (question.correctAnswers.includes(optionIndex)) {
        newCorrectAnswers = question.correctAnswers.filter(i => i !== optionIndex);
      } else {
        newCorrectAnswers = [...question.correctAnswers, optionIndex];
      }
    }

    updateQuestion(questionId, { correctAnswers: newCorrectAnswers });
  };

  const generateInvitationCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setValue('invitationCode', code);
  };

  const validateQuestions = (): boolean => {
    if (questions.length === 0) {
      toast.error('Ajoutez au moins une question');
      return false;
    }

    for (const question of questions) {
      if (!question.question.trim()) {
        toast.error('Toutes les questions doivent avoir un texte');
        return false;
      }

      if (question.options.some(opt => !opt.trim())) {
        toast.error('Toutes les options doivent être remplies');
        return false;
      }

      if (question.correctAnswers.length === 0) {
        toast.error('Chaque question doit avoir au moins une réponse correcte');
        return false;
      }

      if (question.points <= 0) {
        toast.error('Les points doivent être supérieurs à 0');
        return false;
      }
    }

    return true;
  };

  const onSubmit = async (data: TestFormData) => {
    if (!user) {
      toast.error('Vous devez être connecté');
      return;
    }

    if (!validateQuestions()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const testQuestions: TestQuestion[] = questions.map(q => ({
        id: q.id,
        question: q.question,
        type: q.type,
        options: q.options,
        correctAnswers: q.correctAnswers,
        points: q.points,
      }));

      const testData = {
        title: data.title,
        description: data.description,
        discipline: data.discipline as Discipline,
        questions: testQuestions,
        duration: data.duration,
        visibility: data.visibility,
        invitationCode: data.visibility === 'private' ? data.invitationCode : undefined,
      };

      await createTest(
        testData,
        user.id,
        `${user.firstName} ${user.lastName}`,
        user.avatar
      );

      toast.success('Test publié avec succès!');
      navigate('/dashboard');
    } catch (error) {
      console.error('Error publishing test:', error);
      toast.error('Erreur lors de la publication du test');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <Button
        variant="ghost"
        onClick={() => navigate('/dashboard')}
        className="mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Retour au tableau de bord
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Publier un test</CardTitle>
          <CardDescription>
            Créez un quiz avec des questions à choix multiples ou à réponse unique
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Test Information */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Informations du test</h3>

              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Titre du test *</Label>
                <Input
                  id="title"
                  {...register('title')}
                  placeholder="Ex: Quiz - Équations différentielles"
                />
                {errors.title && (
                  <p className="text-sm text-destructive">{errors.title.message}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  placeholder="Décrivez le contenu du test..."
                  rows={4}
                />
                {errors.description && (
                  <p className="text-sm text-destructive">{errors.description.message}</p>
                )}
              </div>

              {/* Discipline and Duration */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="discipline">Discipline *</Label>
                  <Select onValueChange={(value) => setValue('discipline', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une discipline" />
                    </SelectTrigger>
                    <SelectContent>
                      {disciplines.map((discipline) => (
                        <SelectItem key={discipline.value} value={discipline.value}>
                          {discipline.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.discipline && (
                    <p className="text-sm text-destructive">{errors.discipline.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration">Durée (minutes) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    {...register('duration', { valueAsNumber: true })}
                    placeholder="30"
                    min="1"
                  />
                  {errors.duration && (
                    <p className="text-sm text-destructive">{errors.duration.message}</p>
                  )}
                </div>
              </div>

              {/* Visibility */}
              <div className="space-y-4">
                <Label>Visibilité</Label>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={visibility === 'private'}
                    onCheckedChange={(checked) =>
                      setValue('visibility', checked ? 'private' : 'public')
                    }
                  />
                  <Label className="font-normal">
                    {visibility === 'private' ? 'Privé' : 'Public'}
                  </Label>
                </div>

                {visibility === 'private' && (
                  <div className="space-y-2">
                    <Label htmlFor="invitationCode">Code d'invitation</Label>
                    <div className="flex gap-2">
                      <Input
                        id="invitationCode"
                        {...register('invitationCode')}
                        placeholder="Ex: ABC12345"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={generateInvitationCode}
                      >
                        Générer
                      </Button>
                    </div>
                    <Alert>
                      <AlertDescription>
                        Ce code sera nécessaire pour accéder à ce test privé
                      </AlertDescription>
                    </Alert>
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Questions Section */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  Questions ({questions.length})
                </h3>
                <Button
                  type="button"
                  onClick={addQuestion}
                  variant="outline"
                  size="sm"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Ajouter une question
                </Button>
              </div>

              {questions.length === 0 ? (
                <Alert>
                  <HelpCircle className="h-4 w-4" />
                  <AlertDescription>
                    Ajoutez au moins une question pour créer votre test
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-6">
                  {questions.map((question, qIndex) => (
                    <Card key={question.id} className="border-2">
                      <CardHeader className="pb-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2 flex-1">
                            <GripVertical className="h-5 w-5 text-muted-foreground" />
                            <div className="flex-1 space-y-4">
                              <div className="space-y-2">
                                <Label>Question {qIndex + 1} *</Label>
                                <Textarea
                                  value={question.question}
                                  onChange={(e) => updateQuestion(question.id, { question: e.target.value })}
                                  placeholder="Entrez votre question..."
                                  rows={2}
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label>Type de question</Label>
                                  <Select
                                    value={question.type}
                                    onValueChange={(value: QuestionType) =>
                                      updateQuestion(question.id, { 
                                        type: value,
                                        correctAnswers: [] // Reset correct answers when type changes
                                      })
                                    }
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="single-answer">Réponse unique</SelectItem>
                                      <SelectItem value="multiple-choice">Choix multiples</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div className="space-y-2">
                                  <Label>Points</Label>
                                  <Input
                                    type="number"
                                    min="1"
                                    value={question.points}
                                    onChange={(e) => updateQuestion(question.id, { points: parseInt(e.target.value) || 1 })}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeQuestion(question.id)}
                            className="ml-2"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label>Options de réponse</Label>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => addOption(question.id)}
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Ajouter une option
                            </Button>
                          </div>

                          {question.options.map((option, oIndex) => (
                            <div key={oIndex} className="flex items-center gap-2">
                              {question.type === 'single-answer' ? (
                                <RadioGroup
                                  value={question.correctAnswers[0]?.toString() || ''}
                                  onValueChange={() => toggleCorrectAnswer(question.id, oIndex)}
                                >
                                  <RadioGroupItem value={oIndex.toString()} />
                                </RadioGroup>
                              ) : (
                                <Checkbox
                                  checked={question.correctAnswers.includes(oIndex)}
                                  onCheckedChange={() => toggleCorrectAnswer(question.id, oIndex)}
                                />
                              )}
                              <Input
                                value={option}
                                onChange={(e) => updateOption(question.id, oIndex, e.target.value)}
                                placeholder={`Option ${oIndex + 1}`}
                                className="flex-1"
                              />
                              {question.options.length > 2 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeOption(question.id, oIndex)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>

                        <p className="text-xs text-muted-foreground">
                          {question.type === 'single-answer' 
                            ? 'Sélectionnez la bonne réponse'
                            : 'Sélectionnez toutes les bonnes réponses'}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Submit Buttons */}
            <div className="flex gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/dashboard')}
                className="flex-1"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || questions.length === 0}
                className="flex-1"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Publication...
                  </>
                ) : (
                  'Publier le test'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
