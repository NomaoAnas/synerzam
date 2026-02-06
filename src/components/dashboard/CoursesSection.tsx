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
import { BookOpen, Plus, MoreVertical, Edit, Trash2, Eye, Download, Heart } from 'lucide-react';
import { Course } from '@/types';
import { useCourseStore } from '@/store/courseStore';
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
import { EditCourseModal } from '@/components/modals/EditCourseModal';

interface CoursesSectionProps {
  courses: Course[];
  loading: boolean;
  onPublishCourse: () => void;
}

export function CoursesSection({ courses, loading, onPublishCourse }: CoursesSectionProps) {
  const { deleteCourse } = useCourseStore();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [courseToEdit, setCourseToEdit] = useState<Course | null>(null);

  const handleDeleteClick = (courseId: string) => {
    setCourseToDelete(courseId);
    setDeleteDialogOpen(true);
  };

  const handleEditClick = (course: Course) => {
    setCourseToEdit(course);
    setEditModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (courseToDelete) {
      const course = courses.find(c => c.id === courseToDelete);
      if (course) {
        await deleteCourse(courseToDelete, course.teacherId);
      }
      setDeleteDialogOpen(false);
      setCourseToDelete(null);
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
          <h2 className="text-2xl font-bold">Mes Cours</h2>
          <p className="text-muted-foreground">{courses.length} cours publiés</p>
        </div>
        <Button onClick={onPublishCourse} className="bg-violet-600 hover:bg-violet-700">
          <Plus className="w-4 h-4 mr-2" />
          Nouveau cours
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full mx-auto" />
        </div>
      ) : courses.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">Vous n'avez pas encore publié de cours</p>
            <Button onClick={onPublishCourse} className="bg-violet-600 hover:bg-violet-700">
              Publier votre premier cours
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
                {courses.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell className="font-medium max-w-xs truncate">
                      {course.title}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{course.discipline}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{course.typeFile}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={course.visibility === 'public' ? 'default' : 'secondary'}
                        className={course.visibility === 'public' ? 'bg-green-600' : ''}
                      >
                        {course.visibility === 'public' ? 'Public' : 'Privé'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">{course.viewsCount || 0}</TableCell>
                    <TableCell className="text-center">{course.likeCount || 0}</TableCell>
                    <TableCell className="text-center">{course.downloadCount || 0}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(course.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditClick(course)}>
                            <Edit className="w-4 h-4 mr-2" />
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => handleDeleteClick(course.id)}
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

      {courseToEdit && (
        <EditCourseModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          course={courseToEdit}
          onSuccess={onPublishCourse}
        />
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous sûr ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le cours sera définitivement supprimé.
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
