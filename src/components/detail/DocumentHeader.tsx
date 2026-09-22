import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, GraduationCap, Library, Lock } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatCount, formatDate, getDiscipline, initials } from '@/lib/content';
import { cn } from '@/lib/utils';

interface DocumentHeaderProps {
  /** Liste parente, pour le lien de retour : « /courses » et « Cours ». */
  sectionTo: string;
  sectionLabel: string;
  title: string;
  discipline?: string | null;
  publishedAt?: string;
  isPrivate?: boolean;
  /** Bibliothèque personnelle : visible par l'auteur seul. */
  isPersonal?: boolean;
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
 * En-tête d'une fiche, réduit à l'essentiel : d'où l'on vient, ce qu'est le
 * document, qui l'a partagé, et le geste attendu. Le reste attend plus bas.
 */
export const DocumentHeader = ({
  sectionTo,
  sectionLabel,
  title,
  discipline,
  publishedAt,
  isPrivate,
  isPersonal,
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

  return (
    <header>
      <Link
        to={sectionTo}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {sectionLabel}
      </Link>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Link
          to={`${sectionTo}?discipline=${subject.value}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-muted"
        >
          <span className={cn('h-2 w-2 rounded-full', subject.solid)} aria-hidden />
          {subject.label}
        </Link>
        {badge && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-ink-foreground">
            <BadgeIcon className="h-3.5 w-3.5" aria-hidden />
            {badge}
          </span>
        )}
        {hasCorrection && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            {badgeKind === 'exam' && badge ? 'Avec corrigé' : 'Corrigé'}
          </span>
        )}
        {isPersonal && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            Bibliothèque personnelle
          </span>
        )}
        {isPrivate && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            Accès sur code
          </span>
        )}
      </div>

      <h1 className="mt-3 max-w-4xl text-[1.75rem] leading-tight tracking-tight md:text-[2.25rem]">{title}</h1>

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
        {!isPersonal && (
          <>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1 font-numeric">
              <Eye className="h-4 w-4" aria-hidden />
              {formatCount(views)} {views > 1 ? 'vues' : 'vue'}
            </span>
          </>
        )}
      </div>

      {actions && <div className="mt-6 flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
};
