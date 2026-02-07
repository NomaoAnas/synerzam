import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TestCard } from '@/components/cards/TestCard';
import { ClipboardList, Plus } from 'lucide-react';
import { Test } from '@/types';
import { useState } from 'react';
import { EditTestModal } from '@/components/modals/EditTestModal';
import { useTestStore } from '@/store/testStore';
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

interface TestsSectionProps {
  tests: Test[];
  loading: boolean;
  onPublishTest: () => void;
}

export function TestsSection({ tests, loading, onPublishTest }: TestsSectionProps) {
  const { deleteTest } = useTestStore();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [testToDelete, setTestToDelete] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [testToEdit, setTestToEdit] = useState<Test | null>(null);

  const handleDeleteClick = (testId: string) => {
    setTestToDelete(testId);
    setDeleteDialogOpen(true);
  };

  const handleEditClick = (test: Test) => {
    setTestToEdit(test);
    setEditModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (testToDelete) {
      await deleteTest(testToDelete);
      setDeleteDialogOpen(false);
      setTestToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Mes Tests</h2>
          <p className="text-muted-foreground">{tests.length} tests publiés</p>
        </div>
        <Button onClick={onPublishTest} className="bg-violet-600 hover:bg-violet-700">
          <Plus className="w-4 h-4 mr-2" />
          Nouveau test
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full mx-auto" />
        </div>
      ) : tests.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ClipboardList className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">Vous n'avez pas encore publié de test</p>
            <Button onClick={onPublishTest} className="bg-violet-600 hover:bg-violet-700">
              Publier votre premier test
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map((test) => (
            <div key={test.id} className="relative group">
              <TestCard test={test} />
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleEditClick(test)}
                  className=" shadow-md hover:bg-violet-800bg-violet-600"
                >
                  Modifier
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleDeleteClick(test.id)}
                  className="shadow-md"
                >
                  Supprimer
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {testToEdit && (
        <EditTestModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          test={testToEdit}
          onSuccess={onPublishTest}
        />
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous sûr ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le test sera définitivement supprimé.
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
