import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, ExternalLink, Flag, Heart, Lock, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, getDiscipline, getFileType } from '@/lib/content';
import { cn } from '@/lib/utils';

interface DocumentSidebarProps {
  discipline?: string | null;
  fileType?: string | null;
  publishedAt?: string;
  updatedAt?: string;
  isDownloadable?: boolean;
  isPrivate?: boolean;
  /** Faux tant que le code d'invitation n'a pas été saisi. */
  canAccess: boolean;
  isLiked?: boolean;
  onDownload: () => void;
  onOpen: () => void;
  onLike: () => void;
  onShare: () => void;
  onReport: () => void;
  /** Encart supplémentaire, par exemple la correction d'un exercice. */
  children?: ReactNode;
}

/**
 * Colonne d'actions d'une fiche.
 *
 * Le téléchargement est l'action attendue : il occupe seul le premier rang, le
 * reste passe au second plan.
 */
export const DocumentSidebar = ({
  discipline,
  fileType,
  publishedAt,
  updatedAt,
  isDownloadable,
  isPrivate,
  canAccess,
  isLiked,
  onDownload,
  onOpen,
  onLike,
  onShare,
  onReport,
  children,
}: DocumentSidebarProps) => {
  const subject = getDiscipline(discipline);
  const file = getFileType(fileType);

  return (
    <div className="space-y-6 lg:sticky lg:top-24">
      <div className="rounded-lg border border-border bg-card p-5">
        {!canAccess && isPrivate ? (
          <>
            <p className="flex items-start gap-2.5 text-sm text-muted-foreground">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
              Ce document est réservé. Saisissez le code communiqué par son auteur pour l'ouvrir.
            </p>
            <Button className="mt-4 w-full" onClick={onOpen}>
              Saisir le code d'accès
            </Button>
          </>
        ) : (
          <div className="space-y-2">
            {isDownloadable ? (
              <Button className="w-full" size="lg" onClick={onDownload}>
                <Download className="h-4 w-4" aria-hidden />
                Télécharger
              </Button>
            ) : (
              <p className="rounded-md bg-muted px-3 py-2.5 text-center text-xs text-muted-foreground">
                L'auteur n'autorise pas le téléchargement
              </p>
            )}
            <Button variant="outline" className="w-full" onClick={onOpen}>
              <ExternalLink className="h-4 w-4" aria-hidden />
              Ouvrir le document
            </Button>
          </div>
        )}

        <div className="mt-3 flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            className={cn('flex-1', isLiked && 'text-primary')}
            onClick={onLike}
            aria-pressed={isLiked}
          >
            <Heart className={cn('h-4 w-4', isLiked && 'fill-current')} aria-hidden />
            {isLiked ? 'Aimé' : "J'aime"}
          </Button>
          <Button variant="ghost" size="sm" className="flex-1" onClick={onShare}>
            <Share2 className="h-4 w-4" aria-hidden />
            Partager
          </Button>
        </div>
      </div>

      {children}

      {/* Fiche signalétique */}
      <div className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Informations
        </h2>
        <dl className="mt-4 space-y-3 text-sm">
          <Row label="Discipline">
            <Link to={`/courses?discipline=${subject.value}`} className={cn('hover:underline', subject.text)}>
              {subject.label}
            </Link>
          </Row>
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
          <Row label="Visibilité">{isPrivate ? 'Sur code d’accès' : 'Public'}</Row>
        </dl>
      </div>

      <button
        onClick={onReport}
        className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <Flag className="h-3.5 w-3.5" aria-hidden />
        Signaler ce document
      </button>
    </div>
  );
};

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt className="shrink-0 text-muted-foreground">{label}</dt>
    <dd className="text-right font-medium">{children}</dd>
  </div>
);
