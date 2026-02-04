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

interface ReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contentType: ContentType;
  contentId: string;
  contentTitle: string;
}

const REPORT_REASONS = [
  { value: 'inappropriate', label: 'Contenu inapproprié' },
  { value: 'incorrect', label: 'Informations incorrectes' },
  { value: 'spam', label: 'Spam ou publicité' },
  { value: 'copyright', label: 'Violation de droits d\'auteur' },
  { value: 'other', label: 'Autre raison' },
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
      toast.error('Vous devez être connecté pour signaler un contenu');
      return;
    }

    if (!selectedReason) {
      toast.error('Veuillez sélectionner une raison');
      return;
    }

    if (selectedReason === 'other' && !customReason.trim()) {
      toast.error('Veuillez décrire la raison du signalement');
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

      toast.success('Signalement envoyé avec succès');
      onOpenChange(false);
      setSelectedReason('');
      setCustomReason('');
    } catch (error) {
      toast.error('Erreur lors de l\'envoi du signalement');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-orange-500" />
            Signaler ce contenu
          </DialogTitle>
          <DialogDescription>
            Vous êtes sur le point de signaler : <strong>{contentTitle}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <Label>Raison du signalement</Label>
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
              <Label htmlFor="customReason">Précisez la raison</Label>
              <Textarea
                id="customReason"
                placeholder="Décrivez la raison du signalement..."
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
            Annuler
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !selectedReason}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Envoyer le signalement
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
