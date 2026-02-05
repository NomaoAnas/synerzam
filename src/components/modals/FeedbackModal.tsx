import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Star, Send, Heart } from 'lucide-react';
import { toast } from 'sonner';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/services/firebase';
import { useAuthStore } from '@/store/authStore';

interface FeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const FeedbackModal = ({ open, onOpenChange }: FeedbackModalProps) => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [formData, setFormData] = useState({
    type: 'suggestion',
    message: '',
    email: user?.email || ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.message.trim()) {
      toast.error('Veuillez saisir votre message');
      return;
    }

    if (!user && !formData.email.trim()) {
      toast.error('Veuillez saisir votre email');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'feedback'), {
        userId: user?.id || null,
        userName: user ? `${user.firstName} ${user.lastName}` : 'Anonyme',
        email: formData.email || user?.email || '',
        type: formData.type,
        message: formData.message,
        rating,
        timestamp: Timestamp.now(),
        status: 'nouveau'
      });

      toast.success('Merci pour votre retour ! Nous l\'apprécions beaucoup. ❤️');
      setFormData({
        type: 'suggestion',
        message: '',
        email: user?.email || ''
      });
      setRating(5);
      onOpenChange(false);
    } catch (error) {
      console.error('Erreur lors de l\'envoi du feedback:', error);
      toast.error('Erreur lors de l\'envoi du feedback');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Heart className="h-6 w-6 text-violet-600" />
            Votre avis nous intéresse !
          </DialogTitle>
          <DialogDescription>
            Aidez-nous à améliorer Studnet en partageant vos suggestions, idées ou en signalant des problèmes.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Rating */}
          <div className="space-y-2">
            <Label>Comment évaluez-vous votre expérience ?</Label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= (hoveredRating || rating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm text-muted-foreground">
                {rating === 5 && '🎉 Excellent !'}
                {rating === 4 && '😊 Très bien'}
                {rating === 3 && '🙂 Bien'}
                {rating === 2 && '😕 Peut mieux faire'}
                {rating === 1 && '😞 Pas satisfait'}
              </span>
            </div>
          </div>

          {/* Type de feedback */}
          <div className="space-y-3">
            <Label>Type de retour</Label>
            <RadioGroup value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="suggestion" id="suggestion" />
                <Label htmlFor="suggestion" className="font-normal cursor-pointer">
                  💡 Suggestion d'amélioration
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="bug" id="bug" />
                <Label htmlFor="bug" className="font-normal cursor-pointer">
                  🐛 Signaler un bug
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="feature" id="feature" />
                <Label htmlFor="feature" className="font-normal cursor-pointer">
                  ✨ Demande de fonctionnalité
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="compliment" id="compliment" />
                <Label htmlFor="compliment" className="font-normal cursor-pointer">
                  ❤️ Compliment / Encouragement
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="other" id="other" />
                <Label htmlFor="other" className="font-normal cursor-pointer">
                  💬 Autre
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Email si non connecté */}
          {!user && (
            <div className="space-y-2">
              <Label htmlFor="email">Votre email (optionnel)</Label>
              <Input
                id="email"
                type="email"
                placeholder="votre@email.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Pour que nous puissions vous répondre si nécessaire
              </p>
            </div>
          )}

          {/* Message */}
          <div className="space-y-2">
            <Label htmlFor="message">Votre message *</Label>
            <Textarea
              id="message"
              placeholder="Partagez vos idées, suggestions ou problèmes rencontrés..."
              rows={5}
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              required
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              disabled={loading}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700"
              disabled={loading}
            >
              {loading ? (
                <>Envoi en cours...</>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Envoyer
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
