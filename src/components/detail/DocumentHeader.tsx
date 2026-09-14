import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, Eye, GraduationCap, Heart, Lock } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatCount, formatDate, getDiscipline, getFileType, initials } from '@/lib/content';
import { cn } from '@/lib/utils';

interface DocumentHeaderProps {
  /** Section parente, pour le fil d'Ariane : « /courses » et « Cours ». */
  sectionTo: string;
  sectionLabel: string;
  title: string;
  discipline?: string | null;
  fileType?: string | null;
  publishedAt?: string;
  isPrivate?: boolean;
  /** Bibliothèque personnelle : visible par l'auteur seul. */
  isPersonal?: boolean;
  hasCorrection?: boolean;
  /** Sujets d'examen : « Bac 2024 · Session principale ». */
  examLabel?: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  views?: number;
  downloads?: number;
  likes?: number;
  /** Barre d'actions (télécharger, aimer, partager…), placée sous le titre. */
  actions?: ReactNode;
}

/**
 * En-tête d'une fiche, à la manière des liseuses en ligne : fil d'Ariane,
 * titre, auteur et chiffres sur une ligne, puis les actions — le bouton de
 * téléchargement reste au-dessus de la ligne de flottaison, même sur mobile.
 */
export const DocumentHeader = ({
  sectionTo,
  sectionLabel,
  title,
  discipline,
  fileType,
  publishedAt,
  isPrivate,
  isPersonal,
  hasCorrection,
  examLabel,
  authorId,
  authorName,
  authorAvatar,
  views = 0,
  downloads = 0,
  likes = 0,
  actions,
}: DocumentHeaderProps) => {
  const subject = getDiscipline(discipline);
  const file = getFileType(fileType);
  const FileIcon = file.icon;

  return (
    <header>
      <nav aria-label="Fil d'Ariane" className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        <Link to="/" className="transition-colors hover:text-foreground">
          Accueil
        </Link>
        <span aria-hidden>/</span>
        <Link to={sectionTo} className="transition-colors hover:text-foreground">
          {sectionLabel}
        </Link>
        <span aria-hidden>/</span>
        <Link
          to={`${sectionTo}?discipline=${subject.value}`}
          className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
        >
          <span className={cn('h-2 w-2 rounded-full', subject.solid)} aria-hidden />
          {subject.label}
        </Link>
      </nav>

      {examLabel && (
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-ink-foreground">
          <GraduationCap className="h-3.5 w-3.5" aria-hidden />
          {examLabel}
        </p>
      )}

      <h1 className={cn('max-w-4xl text-2xl leading-tight md:text-[2rem]', examLabel ? 'mt-2.5' : 'mt-3')}>{title}</h1>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
        <Link to={`/profile/${authorId}`} className="group flex items-center gap-2.5">
          <Avatar className="h-8 w-8 border border-border">
            <AvatarImage src={authorAvatar} alt="" />
            <AvatarFallback className="bg-secondary text-[11px] font-semibold text-secondary-foreground">
              {initials(authorName)}
            </AvatarFallback>
          </Avatar>
          <span>
            <span className="font-semibold text-foreground transition-colors group-hover:text-primary">{authorName}</span>
            {publishedAt && (
              <>
                <span aria-hidden> · </span>
                <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
              </>
            )}
          </span>
        </Link>

        <span className="inline-flex items-center gap-1.5">
          <FileIcon className="h-4 w-4" aria-hidden />
          {file.label}
        </span>

        <dl className="flex items-center gap-4 font-numeric">
          <div className="flex items-center gap-1.5" title="Consultations">
            <Eye className="h-4 w-4" aria-hidden />
            <dt className="sr-only">Consultations</dt>
            <dd>{formatCount(views)}</dd>
          </div>
          <div className="flex items-center gap-1.5" title="Téléchargements">
            <Download className="h-4 w-4" aria-hidden />
            <dt className="sr-only">Téléchargements</dt>
            <dd>{formatCount(downloads)}</dd>
          </div>
          <div className="flex items-center gap-1.5" title="Mentions j'aime">
            <Heart className="h-4 w-4" aria-hidden />
            <dt className="sr-only">Mentions j'aime</dt>
            <dd>{formatCount(likes)}</dd>
          </div>
        </dl>

        {hasCorrection && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            {examLabel ? 'Avec corrigé' : 'Corrigé'}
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
            Accès restreint
          </span>
        )}
      </div>

      {actions && <div className="mt-5 flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
};
