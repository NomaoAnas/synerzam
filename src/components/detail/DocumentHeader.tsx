import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Download, Eye, Heart, Lock } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatCount, formatDate, getDiscipline, getFileType, initials } from '@/lib/content';
import { cn } from '@/lib/utils';

interface DocumentHeaderProps {
  backTo: string;
  backLabel: string;
  title: string;
  description?: string;
  discipline?: string | null;
  fileType?: string | null;
  publishedAt?: string;
  isPrivate?: boolean;
  hasCorrection?: boolean;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  views?: number;
  downloads?: number;
  likes?: number;
}

/** En-tête d'une fiche : fil d'Ariane, qualification, titre, auteur et compteurs. */
export const DocumentHeader = ({
  backTo,
  backLabel,
  title,
  description,
  discipline,
  fileType,
  publishedAt,
  isPrivate,
  hasCorrection,
  authorId,
  authorName,
  authorAvatar,
  views = 0,
  downloads = 0,
  likes = 0,
}: DocumentHeaderProps) => {
  const subject = getDiscipline(discipline);
  const SubjectIcon = subject.icon;
  const file = getFileType(fileType);

  return (
    <header>
      <Link
        to={backTo}
        className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
        {backLabel}
      </Link>

      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
        <Link
          to={`${backTo}?discipline=${subject.value}`}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold uppercase tracking-wider text-primary-foreground transition-transform hover:-translate-y-0.5',
            subject.solid,
          )}
        >
          <SubjectIcon className="h-3.5 w-3.5" aria-hidden />
          {subject.label}
        </Link>
        <span className="font-medium text-muted-foreground">{file.label}</span>
        {publishedAt && (
          <>
            <span className="text-border" aria-hidden>
              ·
            </span>
            <time dateTime={publishedAt} className="text-muted-foreground">
              {formatDate(publishedAt)}
            </time>
          </>
        )}
        {hasCorrection && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 font-medium text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            Corrigé
          </span>
        )}
        {isPrivate && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 font-medium text-warning">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            Accès restreint
          </span>
        )}
      </div>

      <h1 className="mt-3 max-w-3xl">{title}</h1>

      {description && (
        <p className="mt-5 max-w-[68ch] text-base leading-relaxed text-muted-foreground md:text-lg">
          {description}
        </p>
      )}

      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
        <Link to={`/profile/${authorId}`} className="group flex items-center gap-3">
          <Avatar className="h-10 w-10 border border-border">
            <AvatarImage src={authorAvatar} alt="" />
            <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
              {initials(authorName)}
            </AvatarFallback>
          </Avatar>
          <span>
            <span className="block text-sm font-medium transition-colors group-hover:text-primary">
              {authorName}
            </span>
            <span className="block text-xs text-muted-foreground">Voir ses documents</span>
          </span>
        </Link>

        <dl className="flex items-center gap-5 text-sm text-muted-foreground font-numeric">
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
      </div>
    </header>
  );
};
