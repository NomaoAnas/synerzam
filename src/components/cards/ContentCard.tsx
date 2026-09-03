import { Link } from 'react-router-dom';
import { CheckCircle2, Download, Eye, Lock } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ContentCover } from '@/components/common/ContentCover';
import { getDiscipline, formatCount, formatDate, initials } from '@/lib/content';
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
 * Parti pris : une couverture qui donne à la grille son rythme, puis une
 * hiérarchie de texte classique — discipline, titre, résumé, auteur. Pas
 * d'ombre au repos, un filet suffit à détacher la carte du papier.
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
}: ContentCardProps) => {
  const subject = getDiscipline(discipline);

  return (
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
          className="aspect-[16/10] w-full border-b border-border"
        />

        <div className="flex flex-1 flex-col p-5">
          <div className="mb-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className={cn('text-xs font-semibold uppercase tracking-wider', subject.text)}>
              {subject.label}
            </span>
            {publishedAt && (
              <>
                <span className="text-xs text-muted-foreground" aria-hidden>
                  ·
                </span>
                <span className="text-xs text-muted-foreground">{formatDate(publishedAt)}</span>
              </>
            )}
          </div>

          <h3 className="text-base font-semibold leading-snug transition-colors group-hover:text-primary">
            <span className="line-clamp-2">{title}</span>
          </h3>

          {description && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
          )}

          {(hasCorrection || isPrivate) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {hasCorrection && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                  Corrigé
                </span>
              )}
              {isPrivate && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">
                  <Lock className="h-3.5 w-3.5" aria-hidden />
                  Privé
                </span>
              )}
            </div>
          )}

          <footer className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
            <span className="flex min-w-0 items-center gap-2">
              <Avatar className="h-6 w-6 border border-border">
                <AvatarImage src={authorAvatar} alt="" />
                <AvatarFallback className="bg-secondary text-[10px] font-semibold text-secondary-foreground">
                  {initials(authorName)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate font-medium text-foreground/80">{authorName}</span>
            </span>

            {stats && (
              <span className="flex shrink-0 items-center gap-3 font-numeric">
                <span className="flex items-center gap-1" title={`${stats.viewsCount} vues`}>
                  <Eye className="h-3.5 w-3.5" aria-hidden />
                  {formatCount(stats.viewsCount)}
                  <span className="sr-only">vues</span>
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
};
