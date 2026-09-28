import { ReactNode } from 'react';
import { Download, ExternalLink, Flag, Heart, Lock, MoreHorizontal, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatCount } from '@/lib/content';
import { cn } from '@/lib/utils';

interface DocumentActionsProps {
  /** Faux tant que le code d'accès n'a pas été saisi. */
  canAccess: boolean;
  isPrivate?: boolean;
  isDownloadable?: boolean;
  isLiked?: boolean;
  likes?: number;
  onUnlock: () => void;
  onDownload: () => void;
  onLike: () => void;
  /** Absent pour un document personnel : il ne se partage pas. */
  onShare?: () => void;
  /** Ouvrir le fichier dans un nouvel onglet, si la liseuse ne l'affiche pas. */
  onOpen?: () => void;
  onReport?: () => void;
}

/**
 * Actions d'une fiche : un geste principal (télécharger, ou saisir le code),
 * deux secondaires, et le reste rangé dans « ⋯ ».
 */
export const DocumentActions = ({
  canAccess,
  isPrivate,
  isDownloadable,
  isLiked,
  likes = 0,
  onUnlock,
  onDownload,
  onLike,
  onShare,
  onOpen,
  onReport,
}: DocumentActionsProps) => (
  <>
    {!canAccess && isPrivate ? (
      <Button onClick={onUnlock} className="h-11 w-full rounded-full px-6 sm:w-auto">
        <Lock className="h-4 w-4" aria-hidden />
        Saisir le code d'accès
      </Button>
    ) : isDownloadable ? (
      <Button onClick={onDownload} className="h-11 w-full rounded-full px-6 sm:w-auto">
        <Download className="h-4 w-4" aria-hidden />
        Télécharger
      </Button>
    ) : (
      <span className="inline-flex h-11 w-full items-center justify-center rounded-full bg-muted px-4 text-sm text-muted-foreground sm:w-auto">
        Lecture en ligne seulement
      </span>
    )}

    <Button
      variant="outline"
      onClick={onLike}
      aria-pressed={isLiked}
      aria-label={isLiked ? 'Retirer des favoris' : 'Aimer ce document'}
      className="h-11 rounded-full px-4"
    >
      <Heart className={cn('h-4 w-4', isLiked && 'fill-current text-primary')} aria-hidden />
      <span className="font-numeric">{formatCount(likes)}</span>
    </Button>

    {onShare && (
      <Button variant="outline" size="icon" onClick={onShare} aria-label="Partager" className="h-11 w-11 rounded-full">
        <Share2 className="h-4 w-4" aria-hidden />
      </Button>
    )}

    {(onOpen || onReport) && (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Plus d'actions" className="h-11 w-11 rounded-full">
            <MoreHorizontal className="h-5 w-5" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          {onOpen && (
            <DropdownMenuItem onClick={onOpen}>
              <ExternalLink className="h-4 w-4" aria-hidden />
              Ouvrir dans un nouvel onglet
            </DropdownMenuItem>
          )}
          {onReport && (
            <DropdownMenuItem onClick={onReport} className="text-destructive focus:text-destructive">
              <Flag className="h-4 w-4" aria-hidden />
              Signaler ce document
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )}
  </>
);

export interface DocumentFact {
  label: string;
  value: ReactNode;
}

interface DocumentAboutProps {
  description?: string;
  /** Quelques repères seulement : matière, épreuve ou auteur, format. */
  facts: DocumentFact[];
}

/** « À propos » : la description, puis une rangée de repères. */
export const DocumentAbout = ({ description, facts }: DocumentAboutProps) => (
  <section aria-labelledby="a-propos">
    <h2 id="a-propos" className="text-lg">
      À propos
    </h2>
    {description && (
      <p className="mt-3 max-w-3xl whitespace-pre-line leading-relaxed text-foreground/85">{description}</p>
    )}
    <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-border p-5 sm:grid-cols-3 lg:grid-cols-4">
      {facts.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</dt>
          <dd className="mt-1 truncate text-sm font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  </section>
);
