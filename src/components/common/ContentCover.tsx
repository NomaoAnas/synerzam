import { cn } from '@/lib/utils';
import { getDiscipline, getFileType } from '@/lib/content';

interface ContentCoverProps {
  title: string;
  discipline?: string | null;
  fileType?: string | null;
  /** Visuel fourni par l'auteur. À défaut, un aplat à la couleur de la matière. */
  imageUrl?: string | null;
  className?: string;
  size?: 'card' | 'detail';
}

/**
 * Bandeau de couverture d'un document.
 *
 * La matière est l'information la plus utile pour trier une grille du regard :
 * elle occupe donc l'aplat, en toutes lettres, dans sa couleur. Le format du
 * fichier passe en second.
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

  if (imageUrl) {
    return (
      <div className={cn('relative overflow-hidden bg-muted', className)}>
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
        {/* Le nom de la matière reste lisible par-dessus n'importe quelle image */}
        <span
          className={cn(
            'absolute inset-x-0 bottom-0 flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-primary-foreground',
            subject.solid,
          )}
        >
          <SubjectIcon className="h-3.5 w-3.5" aria-hidden />
          {subject.label}
        </span>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden text-primary-foreground', subject.solid, className)}>
      {/* Signe de la matière, en très grand et à peine détaché du fond */}
      <SubjectIcon
        aria-hidden
        className={cn(
          'absolute opacity-[0.18]',
          size === 'card' ? '-bottom-6 -right-5 h-32 w-32' : '-bottom-8 -right-6 h-48 w-48',
        )}
        strokeWidth={1.25}
      />

      <div className="relative flex h-full flex-col justify-between p-4">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-foreground/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide backdrop-blur-sm">
          <FileIcon className="h-3 w-3" aria-hidden />
          {file.label}
        </span>

        <span
          className={cn(
            'font-display font-bold uppercase leading-none tracking-tight',
            size === 'card' ? 'text-xl' : 'text-3xl',
          )}
        >
          {subject.label}
        </span>
      </div>
    </div>
  );
};
