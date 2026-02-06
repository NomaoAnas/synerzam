import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useTestStore } from '@/store/testStore';
import { Test } from '@/types';
import { toast } from 'sonner';

interface EditTestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  test: Test;
  onSuccess?: () => void;
}

export const EditTestModal = ({ open, onOpenChange, test, onSuccess }: EditTestModalProps) => {
  const { updateTest } = useTestStore();
  const [loading, setLoading] = useState(false);
  
  const [title, setTitle] = useState(test.title);
  const [description, setDescription] = useState(test.description);
  const [visibility, setVisibility] = useState<'public' | 'private'>(test.visibility);

  useEffect(() => {
    if (open) {
      setTitle(test.title);
      setDescription(test.description);
      setVisibility(test.visibility);
    }
  }, [open, test]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error('Le titre est requis');
      return;
    }

    setLoading(true);

    try {
      const updates: Partial<Test> = {
        title: title.trim(),
        description: description.trim(),
        visibility,
      };

      await updateTest(test.id, updates);
      toast.success('Test modifié avec succès');
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error('Error updating test:', error);
      toast.error('Erreur lors de la modification du test');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Modifier le test</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Titre *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titre du test"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description du test..."
              rows={4}
            />
          </div>

          {/* Visibility */}
          <div className="space-y-2">
            <Label>Visibilité *</Label>
            <RadioGroup value={visibility} onValueChange={(value: 'public' | 'private') => setVisibility(value)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="public" id="public" />
                <Label htmlFor="public" className="font-normal cursor-pointer">
                  Public - Visible par tous
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="private" id="private" />
                <Label htmlFor="private" className="font-normal cursor-pointer">
                  Privé - Accessible uniquement avec un code
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-800">
              <strong>Note :</strong> Vous ne pouvez modifier que le titre, la description et la visibilité.
              Les questions et autres paramètres ne peuvent pas être modifiés après la publication.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading} className="bg-violet-600 hover:bg-violet-700">
              {loading ? 'Modification...' : 'Modifier'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
