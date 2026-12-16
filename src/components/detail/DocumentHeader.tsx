import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Eye, GraduationCap, Library, Lock } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatCount, formatDate, getDiscipline, initials } from '@/lib/content';
import { getKind, libraryPath, type DocumentKind } from '@/lib/library';
import { cn } from '@/lib/utils';

import { plural, t } from '@/i18n';
interface DocumentHeaderProps {
  title: string;
  /** Famille du document, pour le fil d'Ariane. */
  kind: DocumentKind;
  discipline?: string | null;
  publishedAt?: string;
  isPrivate?: boolean;
  hasCorrection?: boolean;
  /** Sujets : « Bac 2024 · Session principale » ; ouvrages : « Dictionnaire · Larousse ». */
  badge?: string;
  badgeKind?: 'exam' | 'book';
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  views?: number;
  /** Télécharger, aimer, partager : juste sous le titre. */
  actions?: ReactNode;
}

/**
 * En-tête d'une fiche, réduit à l'essentiel : ce qu'est le document, qui l'a
 * partagé, et le geste attendu. Le reste attend plus bas.
 */
export const DocumentHeader = ({
  title,
  kind,
  discipline,
  publishedAt,
  isPrivate,
  hasCorrection,
  badge,
  badgeKind = 'exam',
  authorId,
  authorName,
  authorAvatar,
  views = 0,
  actions,
}: DocumentHeaderProps) => {
  const subject = getDiscipline(discipline);
  const BadgeIcon = badgeKind === 'book' ? Library : GraduationCap;
  const family = getKind(kind);

  return (
    <header>
      {/* Fil d'Ariane : où l'on se trouve dans la bibliothèque */}
      <nav aria-label={t('Fil d\'Ariane')} className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link to={libraryPath()} className="hover:text-foreground hover:underline">
          {t('Bibliothèque')}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <Link to={libraryPath({ kinds: [kind] })} className="hover:text-foreground hover:underline">
          {family.plural}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <Link
          to={libraryPath({ kinds: [kind], disciplines: [subject.value] })}
          className="inline-flex items-center gap-1.5 font-medium text-foreground hover:underline"
        >
          <span className={cn('h-2 w-2 rounded-full', subject.solid)} aria-hidden />
          {subject.label}
        </Link>
      </nav>

      <div className="mt-4 flex flex-wrap items-center gap-2 empty:hidden">
        {badge && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-ink-foreground">
            <BadgeIcon className="h-3.5 w-3.5" aria-hidden />
            {badge}
          </span>
        )}
        {hasCorrection && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            {badgeKind === 'exam' && badge ? t('Avec corrigé') : t('Corrigé')}
          </span>
        )}
        {isPrivate && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            {t('Accès sur code')}
          </span>
        )}
      </div>

      <h1 className="mt-3 text-[1.75rem] leading-tight tracking-tight md:text-[2.25rem]">{title}</h1>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
        <Link to={`/profile/${authorId}`} className="group inline-flex items-center gap-2">
          <Avatar className="h-7 w-7 border border-border">
            <AvatarImage src={authorAvatar} alt="" />
            <AvatarFallback className="bg-secondary text-[10px] font-semibold text-secondary-foreground">
              {initials(authorName)}
            </AvatarFallback>
          </Avatar>
          <span className="font-semibold text-foreground transition-colors group-hover:text-primary">{authorName}</span>
        </Link>
        {publishedAt && (
          <>
            <span aria-hidden>·</span>
            <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
          </>
        )}
        <span aria-hidden>·</span>
        <span className="inline-flex items-center gap-1 font-numeric">
          <Eye className="h-4 w-4" aria-hidden />
          {plural(views, '{{count}} vue', '{{count}} vues', { count: formatCount(views) })}
        </span>
      </div>

      {actions && <div className="mt-6 flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
};
