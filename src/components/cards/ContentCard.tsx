import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, GraduationCap, Lock, type LucideIcon } from 'lucide-react';
import { DocumentThumb } from '@/components/documents/DocumentThumb';
import { formatCount, getDiscipline } from '@/lib/content';
import type { Thumbnail } from '@/lib/thumbnails';
import type { ContentStats } from '@/hooks/useContentStats';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
export interface ContentCardProps {
  to: string;
  title: string;
  discipline?: string | null;
  fileType?: string | null;
  thumbnail?: Thumbnail | null;
  authorName: string;
  isPrivate?: boolean;
  /** Exercices et sujets : signale qu'une correction accompagne l'énoncé. */
  hasCorrection?: boolean;
  /** Sujets d'examen : « Bac 2024 » ; ouvrages : « Dictionnaire · Larousse ». */
  examLabel?: string;
  /** Icône du badge : toque pour les sujets, livres pour les ouvrages. */
  badgeIcon?: LucideIcon;
  stats?: ContentStats;
  className?: string;
}

/**
 * Un document dans une grille ou un rayon.
 *
 * Pas de carte autour : la page elle-même fait l'objet, posée sur le fond,
 * et le texte vient dessous — c'est la présentation des catalogues de
 * documents, où l'on parcourt des pages plutôt que des encadrés.
 */
export const ContentCard = ({
  to,
  title,
  discipline,
  fileType,
  thumbnail,
  authorName,
  isPrivate,
  hasCorrection,
  examLabel,
  badgeIcon: BadgeIcon = GraduationCap,
  stats,
  className,
}: ContentCardProps) => {
  const subject = getDiscipline(discipline);

  return (
    <article className={cn('group relative', className)}>
      <Link to={to} className="block rounded-sm">
        <div className="relative transition-transform duration-200 ease-out group-hover:-translate-y-1">
          <DocumentThumb
            title={title}
            discipline={discipline}
            fileType={fileType}
            thumbnail={thumbnail}
            examLabel={examLabel}
            className="rounded-[4px] border border-border shadow-warm transition-shadow duration-200 group-hover:shadow-warm-lg"
          />

          {(examLabel || hasCorrection || isPrivate) && (
            <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
              {examLabel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-ink-foreground shadow-warm">
                  <BadgeIcon className="h-3 w-3" aria-hidden />
                  {examLabel}
                </span>
              )}
              {hasCorrection && (
                <span className="inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[11px] font-semibold text-success-foreground shadow-warm">
                  <CheckCircle2 className="h-3 w-3" aria-hidden />
                  {examLabel ? t('Corrigé') : t('Corrigé')}
                </span>
              )}
              {isPrivate && (
                <span className="inline-flex items-center gap-1 rounded-full bg-foreground/80 px-2 py-0.5 text-[11px] font-semibold text-background shadow-warm">
                  <Lock className="h-3 w-3" aria-hidden />
                  {t('Privé')}
                </span>
              )}
            </div>
          )}
        </div>

        <h3 className="mt-3 line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary md:text-sm">
          {title}
        </h3>
      </Link>

      <p className="mt-1 truncate text-xs text-muted-foreground">{authorName}</p>

      <p className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <span className={cn('h-2 w-2 shrink-0 rounded-full', subject.solid)} aria-hidden />
          <span className="truncate">{subject.label}</span>
        </span>
        {stats && (
          <>
            <span aria-hidden>·</span>
            <span className="inline-flex shrink-0 items-center gap-1 font-numeric" title={t('{{viewsCount}} consultations', { viewsCount: stats.viewsCount })}>
              <Eye className="h-3 w-3" aria-hidden />
              {formatCount(stats.viewsCount)}
              <span className="sr-only">{t('consultations')}</span>
            </span>
          </>
        )}
      </p>
    </article>
  );
};
