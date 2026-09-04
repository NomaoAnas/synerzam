import { Link } from 'react-router-dom';
import { CheckCircle2, Download, Eye, Lock } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ContentCover } from '@/components/common/ContentCover';
import { formatCount, formatDate, initials } from '@/lib/content';
import type { ContentStats } from '@/hooks/useContentStats';
import { cn } from '@/lib/utils';

export interface ContentCardProps {
  to: string;
  title: string;
  description?: string;
  discipline?: string | null;
  fileType?: string | null;
  coverUrl?: string | null;
  authorName: string;
  authorAvatar?: string;
  publishedAt?: string;
  isPrivate?: boolean;
  /** Exercices : signale qu'une correction accompagne l'énoncé. */
  hasCorrection?: boolean;
  stats?: ContentStats;
  className?: string;
}

/**
 * Carte d'un document, commune aux cours et aux exercices.
 *
 * La matière tient le haut de la carte en aplat plein : dans une grille, on
 * repère sa matière à la couleur avant même d'avoir lu un titre.
 */
export const ContentCard = ({
  to,
  title,
  description,
  discipline,
  fileType,
  coverUrl,
  authorName,
  authorAvatar,
  publishedAt,
  isPrivate,
  hasCorrection,
  stats,
  className,
}: ContentCardProps) => (
  <article className={cn('h-full', className)}>
    <Link
      to={to}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card card-hover"
    >
      <ContentCover
        title={title}
        discipline={discipline}
        fileType={fileType}
        imageUrl={coverUrl}
        className="h-32 w-full shrink-0"
      />

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg leading-tight transition-colors group-hover:text-primary">
          <span className="line-clamp-2">{title}</span>
        </h3>

        {description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        )}

        {(hasCorrection || isPrivate) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {hasCorrection && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-2.5 py-1 text-xs font-semibold text-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                Corrigé
              </span>
            )}
            {isPrivate && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/12 px-2.5 py-1 text-xs font-semibold text-warning">
                <Lock className="h-3.5 w-3.5" aria-hidden />
                Privé
              </span>
            )}
          </div>
        )}

        <footer className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-muted-foreground">
          <span className="flex min-w-0 items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={authorAvatar} alt="" />
              <AvatarFallback className="bg-secondary text-[10px] font-bold text-secondary-foreground">
                {initials(authorName)}
              </AvatarFallback>
            </Avatar>
            <span className="truncate font-medium text-foreground/75">{authorName}</span>
            {publishedAt && (
              <>
                <span aria-hidden>·</span>
                <span className="shrink-0">{formatDate(publishedAt)}</span>
              </>
            )}
          </span>

          {stats && (
            <span className="flex shrink-0 items-center gap-3 font-numeric">
              <span className="flex items-center gap-1" title={`${stats.viewsCount} consultations`}>
                <Eye className="h-3.5 w-3.5" aria-hidden />
                {formatCount(stats.viewsCount)}
                <span className="sr-only">consultations</span>
              </span>
              <span className="flex items-center gap-1" title={`${stats.downloadCount} téléchargements`}>
                <Download className="h-3.5 w-3.5" aria-hidden />
                {formatCount(stats.downloadCount)}
                <span className="sr-only">téléchargements</span>
              </span>
            </span>
          )}
        </footer>
      </div>
    </Link>
  </article>
);
