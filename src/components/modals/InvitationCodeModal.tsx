import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Lock } from 'lucide-react';

import { t } from '@/i18n';
interface InvitationCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (code: string) => void;
  contentTitle: string;
}

export const InvitationCodeModal = ({
  isOpen,
  onClose,
  onSubmit,
  contentTitle,
}: InvitationCodeModalProps) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError(t('Veuillez entrer un code'));
      return;
    }
    onSubmit(code);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warning/10">
              <Lock className="h-5 w-5 text-warning" />
            </div>
            <DialogTitle>{t('Contenu privé')}</DialogTitle>
          </div>
          <DialogDescription>
            {t('"{{contentTitle}}" est un contenu privé. Entrez le code d\'invitation pour y accéder.', { contentTitle })}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="invitation-code">{t('Code d\'invitation')}</Label>
            <Input
              id="invitation-code"
              type="text"
              placeholder={t('Ex: ABC123')}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError('');
              }}
              className="input-field uppercase tracking-wider"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              {t('Annuler')}
            </Button>
            <Button type="submit" className="">
              {t('Accéder')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
