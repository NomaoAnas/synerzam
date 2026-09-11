import { BookOpen, FileEdit, GraduationCap } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export type PublishKind = 'course' | 'exercise' | 'exam';

interface PublishChoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChoose: (kind: PublishKind) => void;
}

const CHOICES = [
  {
    kind: 'course' as const,
    icon: BookOpen,
    title: 'Un cours',
    description: 'Support de leçon, synthèse, fiche de révision, vidéo explicative.',
  },
  {
    kind: 'exercise' as const,
    icon: FileEdit,
    title: 'Un exercice',
    description: 'Un énoncé, avec ou sans correction — jointe ou dans un fichier à part.',
  },
  {
    kind: 'exam' as const,
    icon: GraduationCap,
    title: "Un sujet d'examen",
    description: 'Bac, brevet, concours ou devoir : le sujet d’une session, et son corrigé.',
  },
];

/** Première étape de la publication : de quel type de document s'agit-il ? */
export const PublishChoiceDialog = ({ open, onOpenChange, onChoose }: PublishChoiceDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Que souhaitez-vous partager ?</DialogTitle>
        <DialogDescription>
          Vous pourrez ensuite choisir qui y a accès et si le fichier peut être téléchargé.
        </DialogDescription>
      </DialogHeader>

      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        {CHOICES.map(({ kind, icon: Icon, title, description }) => (
          <button
            key={kind}
            onClick={() => onChoose(kind)}
            className="group rounded-lg border border-border bg-card p-5 text-left transition-colors hover:border-primary/45 hover:bg-accent/40"
          >
            <span className="grid h-10 w-10 place-items-center rounded-md bg-accent text-accent-foreground">
              <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
            </span>
            <span className="mt-3 block font-semibold transition-colors group-hover:text-primary">{title}</span>
            <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{description}</span>
          </button>
        ))}
      </div>
    </DialogContent>
  </Dialog>
);
