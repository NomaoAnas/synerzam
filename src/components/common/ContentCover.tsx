import { cn } from '@/lib/utils';
import { getDiscipline, getFileType } from '@/lib/content';

interface ContentCoverProps {
  title: string;
  discipline?: string | null;
  fileType?: string | null;
  /** Visuel fourni par l'auteur. À défaut, une couverture typographique est composée. */
  imageUrl?: string | null;
  className?: string;
  /** `card` pour les grilles, `detail` pour l'en-tête d'une fiche. */
  size?: 'card' | 'detail';
}

/**
 * Couverture d'un document.
 *
 * Une grille de documents sans visuel est illisible : à défaut d'image, on
 * compose une couverture à partir de l'initiale du titre, à la manière d'un dos
 * de livre, teintée par la discipline.
 */
export const ContentCover = ({
  title,
  discipline,
  fileType,
  imageUrl,
  className,
  size = 'card',
}: ContentCoverProps) => {
  const subject = getDiscipline(discipline);
  const file = getFileType(fileType);
  const SubjectIcon = subject.icon;
  const FileIcon = file.icon;
  const letter = title?.trim()?.[0]?.toUpperCase() ?? '·';

  if (imageUrl) {
    return (
      <div className={cn('relative overflow-hidden bg-muted', className)}>
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur-sm">
          <FileIcon className="h-3.5 w-3.5" aria-hidden />
          {file.label}
        </span>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-surface', className)}>
      {/* Lavis à la couleur de la discipline */}
      <div className={cn('absolute inset-0 opacity-[0.10]', subject.solid)} aria-hidden />

      {/* Filets horizontaux : évoque une page réglée, sans bruit visuel */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        aria-hidden
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, hsl(var(--border)) 0 1px, transparent 1px 14px)',
          maskImage: 'linear-gradient(to bottom, transparent, black 40%, black 60%, transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 40%, black 60%, transparent)',
        }}
      />

      {/* Initiale du titre, en serif */}
      <span
        aria-hidden
        className={cn(
          'absolute inset-0 flex items-center justify-center font-display leading-none opacity-90 transition-transform duration-500 group-hover:scale-105',
          subject.text,
          size === 'card' ? 'text-[5.5rem]' : 'text-[9rem]',
        )}
      >
        {letter}
      </span>

      {/* Discipline en filigrane */}
      <SubjectIcon
        aria-hidden
        className={cn(
          'absolute -bottom-4 -right-4 opacity-[0.13]',
          subject.text,
          size === 'card' ? 'h-24 w-24' : 'h-36 w-36',
        )}
      />

      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-background/85 px-2.5 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm">
        <FileIcon className="h-3.5 w-3.5" aria-hidden />
        {file.label}
      </span>
    </div>
  );
};
