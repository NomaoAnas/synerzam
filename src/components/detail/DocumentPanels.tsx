import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, Flag, Heart, Lock, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, getDiscipline, getFileType } from '@/lib/content';
import { cn } from '@/lib/utils';

interface DocumentActionsProps {
  /** Faux tant que le code d'invitation n'a pas été saisi. */
  canAccess: boolean;
  isPrivate?: boolean;
  isDownloadable?: boolean;
  isLiked?: boolean;
  onUnlock: () => void;
  onDownload: () => void;
  onLike: () => void;
  /** Absent pour un document personnel : il ne se partage pas. */
  onShare?: () => void;
  onReport?: () => void;
}

/** Barre d'actions d'une fiche. Télécharger passe en premier : c'est le geste attendu. */
export const DocumentActions = ({
  canAccess,
  isPrivate,
  isDownloadable,
  isLiked,
  onUnlock,
  onDownload,
  onLike,
  onShare,
  onReport,
}: DocumentActionsProps) => (
  <>
    {!canAccess && isPrivate ? (
      <Button onClick={onUnlock} className="rounded-full px-5">
        <Lock className="h-4 w-4" aria-hidden />
        Saisir le code d'accès
      </Button>
    ) : isDownloadable ? (
      <Button onClick={onDownload} className="rounded-full px-5">
        <Download className="h-4 w-4" aria-hidden />
        Télécharger
      </Button>
    ) : (
      <span className="inline-flex h-10 items-center rounded-full bg-muted px-4 text-sm text-muted-foreground">
        Téléchargement désactivé par l'auteur
      </span>
    )}

    <Button variant="outline" onClick={onLike} aria-pressed={isLiked} className="rounded-full">
      <Heart className={cn('h-4 w-4', isLiked && 'fill-current text-primary')} aria-hidden />
      {isLiked ? 'Aimé' : "J'aime"}
    </Button>

    {onShare && (
    <Button variant="outline" onClick={onShare} className="rounded-full">
      <Share2 className="h-4 w-4" aria-hidden />
      Partager
    </Button>
    )}

    {onReport && (
    <Button
      variant="ghost"
      size="icon"
      onClick={onReport}
      aria-label="Signaler ce document"
      title="Signaler ce document"
      className="rounded-full text-muted-foreground hover:text-destructive"
    >
      <Flag className="h-4 w-4" aria-hidden />
    </Button>
    )}
  </>
);

interface DocumentInfoProps {
  sectionTo: string;
  discipline?: string | null;
  fileType?: string | null;
  publishedAt?: string;
  updatedAt?: string;
  isDownloadable?: boolean;
  isPrivate?: boolean;
  /** Bibliothèque personnelle : visible par l'auteur seul. */
  isPersonal?: boolean;
  /** Lignes supplémentaires, après la matière (épreuve, année, session…). */
  extraRows?: { label: string; value: ReactNode }[];
  /** Encart supplémentaire, par exemple la correction d'un exercice. */
  children?: ReactNode;
}

/** Fiche signalétique, dans la colonne de droite. */
export const DocumentInfo = ({
  sectionTo,
  discipline,
  fileType,
  publishedAt,
  updatedAt,
  isDownloadable,
  isPrivate,
  isPersonal,
  extraRows = [],
  children,
}: DocumentInfoProps) => {
  const subject = getDiscipline(discipline);
  const file = getFileType(fileType);

  return (
    <section className="rounded-xl border border-border bg-card p-5" aria-labelledby="infos-document">
      <h2 id="infos-document" className="font-sans text-sm font-semibold">
        À propos du document
      </h2>
      <dl className="mt-4 space-y-3 text-sm">
        <Row label="Matière">
          <Link
            to={`${sectionTo}?discipline=${subject.value}`}
            className="inline-flex items-center gap-1.5 hover:text-primary hover:underline"
          >
            <span className={cn('h-2 w-2 rounded-full', subject.solid)} aria-hidden />
            {subject.label}
          </Link>
        </Row>
        {extraRows.map(({ label, value }) => (
          <Row key={label} label={label}>
            {value}
          </Row>
        ))}
        <Row label="Format">{file.label}</Row>
        {publishedAt && <Row label="Publié">{formatDate(publishedAt)}</Row>}
        {updatedAt && updatedAt !== publishedAt && <Row label="Mis à jour">{formatDate(updatedAt)}</Row>}
        <Row label="Téléchargement">
          {isDownloadable ? (
            <span className="inline-flex items-center gap-1.5 text-success">
              <Check className="h-3.5 w-3.5" aria-hidden />
              Autorisé
            </span>
          ) : (
            <span className="text-muted-foreground">Non autorisé</span>
          )}
        </Row>
        <Row label="Accès">{isPersonal ? 'Vous seul' : isPrivate ? 'Sur code' : 'Public'}</Row>
      </dl>
      {children && <div className="mt-5 border-t border-border pt-5">{children}</div>}
    </section>
  );
};

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt className="shrink-0 text-muted-foreground">{label}</dt>
    <dd className="text-right font-medium">{children}</dd>
  </div>
);
