import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BookLock,
  CheckCircle2,
  Download,
  Eye,
  Globe2,
  GraduationCap,
  Heart,
  Link2,
  Lock,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DocumentThumb } from '@/components/documents/DocumentThumb';
import { formatCount, formatDate, getDiscipline } from '@/lib/content';
import type { Thumbnail } from '@/lib/thumbnails';
import type { ContentStats } from '@/hooks/useContentStats';
import type { ContentVisibility } from '@/types';
import { visibilityLabel } from '@/lib/visibility';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
interface StudioDocumentCardProps {
  href: string;
  title: string;
  discipline?: string | null;
  fileType?: string | null;
  thumbnail: Thumbnail | null;
  publishedAt?: string;
  visibility: ContentVisibility;
  hasCorrection?: boolean;
  /** Sujets : « Bac 2024 ». */
  examLabel?: string;
  stats?: ContentStats;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Un document dans le studio.
 *
 * Le haut de la première page sert d'aperçu, comme dans un gestionnaire de
 * fichiers ; en dessous, le titre, la matière et les chiffres qui intéressent
 * l'auteur. Modifier est à un clic, le reste dans le menu.
 */
export const StudioDocumentCard = ({
  href,
  title,
  discipline,
  fileType,
  thumbnail,
  publishedAt,
  visibility,
  hasCorrection,
  examLabel,
  stats,
  onEdit,
  onDelete,
}: StudioDocumentCardProps) => {
  const subject = getDiscipline(discipline);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).toString());
      toast.success(t('Lien copié'));
    } catch {
      toast.error(t('Impossible de copier le lien'));
    }
  };

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-[box-shadow,border-color] duration-200 hover:border-foreground/15 hover:shadow-warm-md">
      {/* Aperçu : le haut de la première page, sur un fond de bureau */}
      <Link to={href} className="relative block aspect-[4/3] overflow-hidden bg-surface px-7 pt-5" aria-label={t('Voir « {{title}} »', { title })}>
        <DocumentThumb
          title={title}
          discipline={discipline}
          fileType={fileType}
          thumbnail={thumbnail}
          examLabel={examLabel}
          className="rounded-t-[4px] border border-b-0 border-border shadow-warm transition-transform duration-300 ease-out group-hover:-translate-y-1"
        />
      </Link>

      <div className="absolute left-3 top-3 flex flex-col items-start gap-1">
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-warm',
            visibility === 'private' ? 'bg-foreground/80 text-background' : 'bg-background text-foreground',
          )}
        >
          {visibility === 'private' ? <Lock className="h-3 w-3" aria-hidden /> : <Globe2 className="h-3 w-3" aria-hidden />}
          {visibilityLabel(visibility)}
        </span>
        {examLabel && (
          <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-ink-foreground shadow-warm">
            <GraduationCap className="h-3 w-3" aria-hidden />
            {examLabel}
          </span>
        )}
        {hasCorrection && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[11px] font-semibold text-success-foreground shadow-warm">
            <CheckCircle2 className="h-3 w-3" aria-hidden />
            {t('Corrigé')}
          </span>
        )}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="icon"
            aria-label={t('Actions sur « {{title}} »', { title })}
            className="absolute right-3 top-3 h-8 w-8 rounded-full bg-background/95 shadow-warm hover:bg-background"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link to={href}>
              <Eye className="h-4 w-4" aria-hidden />
              {t('Voir la fiche')}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onEdit}>
            <Pencil className="h-4 w-4" aria-hidden />
            {t('Modifier')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={copyLink}>
            <Link2 className="h-4 w-4" aria-hidden />
            {t('Copier le lien')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
            <Trash2 className="h-4 w-4" aria-hidden />
            {t('Supprimer')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="flex flex-1 flex-col border-t border-border p-4">
        <Link to={href} className="line-clamp-2 font-semibold leading-snug transition-colors hover:text-primary">
          {title}
        </Link>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className={cn('h-2 w-2 shrink-0 rounded-full', subject.solid)} aria-hidden />
          <span className="truncate">{subject.label}</span>
          {publishedAt && (
            <>
              <span aria-hidden>·</span>
              <span className="shrink-0">{formatDate(publishedAt)}</span>
            </>
          )}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <dl className="flex items-center gap-3.5 text-xs text-muted-foreground font-numeric">
            <div className="flex items-center gap-1" title={t('Consultations')}>
              <Eye className="h-3.5 w-3.5" aria-hidden />
              <dt className="sr-only">{t('Consultations')}</dt>
              <dd>{formatCount(stats?.viewsCount)}</dd>
            </div>
            <div className="flex items-center gap-1" title={t('Téléchargements')}>
              <Download className="h-3.5 w-3.5" aria-hidden />
              <dt className="sr-only">{t('Téléchargements')}</dt>
              <dd>{formatCount(stats?.downloadCount)}</dd>
            </div>
            <div className="flex items-center gap-1" title={t('Mentions j\'aime')}>
              <Heart className="h-3.5 w-3.5" aria-hidden />
              <dt className="sr-only">{t('Mentions j\'aime')}</dt>
              <dd>{formatCount(stats?.likeCount)}</dd>
            </div>
          </dl>
          <Button variant="outline" size="sm" onClick={onEdit} className="h-8 rounded-full px-3">
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            {t('Modifier')}
          </Button>
        </div>
      </div>
    </article>
  );
};
