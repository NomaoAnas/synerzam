import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { FileEdit, Plus, MoreVertical, Edit, Trash2, Eye, Download, Heart } from 'lucide-react';
import { Exercise } from '@/types';
import { useExerciseStore } from '@/store/exerciseStore';
import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { EditExerciseModal } from '@/components/modals/EditExerciseModal';

interface ExercisesSectionProps {
  exercises: Exercise[];
  loading: boolean;
  onPublishExercise: () => void;
}

export function ExercisesSection({ exercises, loading, onPublishExercise }: ExercisesSectionProps) {
  const { deleteExercise } = useExerciseStore();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [exerciseToDelete, setExerciseToDelete] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [exerciseToEdit, setExerciseToEdit] = useState<Exercise | null>(null);

  const handleDeleteClick = (exerciseId: string) => {
    setExerciseToDelete(exerciseId);
    setDeleteDialogOpen(true);
  };

  const handleEditClick = (exercise: Exercise) => {
    setExerciseToEdit(exercise);
    setEditModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (exerciseToDelete) {
      await deleteExercise(exerciseToDelete);
      setDeleteDialogOpen(false);
      setExerciseToDelete(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Mes Exercices</h2>
          <p className="text-muted-foreground">{exercises.length} exercices publiés</p>
        </div>
        <Button onClick={onPublishExercise} className="bg-violet-600 hover:bg-violet-700">
          <Plus className="w-4 h-4 mr-2" />
          Nouvel exercice
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full mx-auto" />
        </div>
      ) : exercises.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileEdit className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">Vous n'avez pas encore publié d'exercice</p>
            <Button onClick={onPublishExercise} className="bg-violet-600 hover:bg-violet-700">
              Publier votre premier exercice
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titre</TableHead>
                  <TableHead>Discipline</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-center">Correction</TableHead>
                  <TableHead className="text-center">Visibilité</TableHead>
                  <TableHead className="text-center">
                    <Eye className="w-4 h-4 inline" />
                  </TableHead>
                  <TableHead className="text-center">
                    <Heart className="w-4 h-4 inline" />
                  </TableHead>
                  <TableHead className="text-center">
                    <Download className="w-4 h-4 inline" />
                  </TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exercises.map((exercise) => (
                  <TableRow key={exercise.id}>
                    <TableCell className="font-medium max-w-xs truncate">
                      {exercise.title}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{exercise.discipline}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{exercise.typeFile}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {exercise.hasCorrection ? (
                        <Badge className="bg-green-600">Oui</Badge>
                      ) : (
                        <Badge variant="secondary">Non</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={exercise.visibility === 'public' ? 'default' : 'secondary'}
                        className={exercise.visibility === 'public' ? 'bg-green-600' : ''}
                      >
                        {exercise.visibility === 'public' ? 'Public' : 'Privé'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">{exercise.viewsCount || 0}</TableCell>
                    <TableCell className="text-center">{exercise.likeCount || 0}</TableCell>
                    <TableCell className="text-center">{exercise.downloadCount || 0}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(exercise.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditClick(exercise)}>
                            <Edit className="w-4 h-4 mr-2" />
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => handleDeleteClick(exercise.id)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {exerciseToEdit && (
        <EditExerciseModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          exercise={exerciseToEdit}
          onSuccess={onPublishExercise}
        />
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous sûr ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. L'exercice sera définitivement supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
