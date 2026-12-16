import { BookOpen, FileEdit, GraduationCap, Library } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { t } from '@/i18n';
export type PublishKind = 'course' | 'exercise' | 'exam' | 'book';

interface PublishChoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChoose: (kind: PublishKind) => void;
}

const CHOICES = [
  {
    kind: 'course' as const,
    icon: BookOpen,
    get title() { return t('Un cours'); },
    get description() { return t('Support de leçon, synthèse, fiche de révision.'); },
  },
  {
    kind: 'exercise' as const,
    icon: FileEdit,
    get title() { return t('Un exercice'); },
    get description() { return t('Un énoncé, avec ou sans correction — jointe ou dans un fichier à part.'); },
  },
  {
    kind: 'exam' as const,
    icon: GraduationCap,
    get title() { return t('Un sujet'); },
    get description() { return t('Devoir, interrogation, examen, concours ou bac, avec son corrigé.'); },
  },
  {
    kind: 'book' as const,
    icon: Library,
    get title() { return t('Un ouvrage'); },
    get description() { return t('Livre, manuel, dictionnaire, roman, mémoire, modèle de lettre…'); },
  },
];

/** Première étape de la publication : de quel type de document s'agit-il ? */
export const PublishChoiceDialog = ({ open, onOpenChange, onChoose }: PublishChoiceDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>{t('Que souhaitez-vous ajouter ?')}</DialogTitle>
        <DialogDescription>
          {t('Vous choisirez ensuite de le publier dans la bibliothèque, ou de le réserver à ceux qui ont le code.')}
        </DialogDescription>
      </DialogHeader>

      <div className="mt-2 grid gap-3 sm:grid-cols-2">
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
