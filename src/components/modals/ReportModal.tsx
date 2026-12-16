import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { AlertCircle, Loader2 } from 'lucide-react';
import { reportService, ContentType } from '@/services/reportService';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';

import { t } from '@/i18n';
interface ReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contentType: ContentType;
  contentId: string;
  contentTitle: string;
}

const REPORT_REASONS = [
  { value: 'inappropriate', get label() { return t('Contenu inapproprié'); } },
  { value: 'incorrect', get label() { return t('Informations incorrectes'); } },
  { value: 'spam', get label() { return t('Spam ou publicité'); } },
  { value: 'copyright', get label() { return t('Violation de droits d\'auteur'); } },
  { value: 'other', get label() { return t('Autre raison'); } },
];

export const ReportModal = ({
  open,
  onOpenChange,
  contentType,
  contentId,
  contentTitle,
}: ReportModalProps) => {
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuthStore();

  const handleSubmit = async () => {
    if (!user) {
      toast.error(t('Vous devez être connecté pour signaler un contenu'));
      return;
    }

    if (!selectedReason) {
      toast.error(t('Veuillez sélectionner une raison'));
      return;
    }

    if (selectedReason === 'other' && !customReason.trim()) {
      toast.error(t('Veuillez décrire la raison du signalement'));
      return;
    }

    setLoading(true);
    try {
      const reason = selectedReason === 'other' 
        ? customReason 
        : REPORT_REASONS.find(r => r.value === selectedReason)?.label || selectedReason;

      await reportService.reportContent(
        contentType,
        contentId,
        user.id,
        `${user.firstName} ${user.lastName}`,
        reason
      );

      toast.success(t('Signalement envoyé avec succès'));
      onOpenChange(false);
      setSelectedReason('');
      setCustomReason('');
    } catch (error) {
      toast.error(t('Erreur lors de l\'envoi du signalement'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-warning" />
            {t('Signaler ce contenu')}
          </DialogTitle>
          <DialogDescription>
            {t('Vous êtes sur le point de signaler :')}{' '}<strong>{contentTitle}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <Label>{t('Raison du signalement')}</Label>
            <RadioGroup value={selectedReason} onValueChange={setSelectedReason}>
              {REPORT_REASONS.map((reason) => (
                <div key={reason.value} className="flex items-center space-x-2">
                  <RadioGroupItem value={reason.value} id={reason.value} />
                  <Label htmlFor={reason.value} className="font-normal cursor-pointer">
                    {reason.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {selectedReason === 'other' && (
            <div className="space-y-2">
              <Label htmlFor="customReason">{t('Précisez la raison')}</Label>
              <Textarea
                id="customReason"
                placeholder={t('Décrivez la raison du signalement...')}
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            {t('Annuler')}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !selectedReason}
            className="bg-warning hover:bg-warning"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t('Envoyer le signalement')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
