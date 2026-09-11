import { useState } from 'react';
import { Play } from 'lucide-react';
import { getDiscipline, getFileType } from '@/lib/content';
import type { Thumbnail } from '@/lib/thumbnails';
import { cn } from '@/lib/utils';

interface DocumentThumbProps {
  title: string;
  discipline?: string | null;
  fileType?: string | null;
  thumbnail?: Thumbnail | null;
  /** Sujets d'examen : « Bac 2024 », imprimé en tête de la page composée. */
  examLabel?: string;
  /** `sm` pour les grilles et rayons, `lg` pour la mise en avant. */
  size?: 'sm' | 'lg';
  className?: string;
}

/** Largeurs des lignes de texte simulées : irrégulières, comme un vrai paragraphe. */
const LINES = [100, 96, 98, 91, 100, 64, 0, 100, 94, 97, 88, 72];

/**
 * Vignette d'un document, au format A4.
 *
 * Avec une image (première page du PDF, capture YouTube…), on l'affiche telle
 * quelle. Sinon, on compose une page : bandeau de la matière, titre en
 * caractères de livre, lignes de texte — de quoi reconnaître un document au
 * premier coup d'œil, là où une icône ne dirait rien. Un sujet d'examen porte
 * en tête le nom de l'épreuve, comme une vraie copie.
 */
export const DocumentThumb = ({
  title,
  discipline,
  fileType,
  thumbnail,
  examLabel,
  size = 'sm',
  className,
}: DocumentThumbProps) => {
  const [failed, setFailed] = useState(false);
  const subject = getDiscipline(discipline);
  const file = getFileType(fileType);
  const FileIcon = file.icon;
  const large = size === 'lg';

  if (thumbnail && !failed) {
    return (
      <div className={cn('relative aspect-[210/297] overflow-hidden bg-paper', className)}>
        <img
          src={thumbnail.url}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={cn(
            'h-full w-full',
            thumbnail.kind === 'page' ? 'object-cover object-top' : 'object-cover object-center',
          )}
        />
        {thumbnail.kind === 'video' && (
          <span className="absolute inset-0 grid place-items-center bg-foreground/10">
            <span
              className={cn(
                'grid place-items-center rounded-full bg-foreground/75 text-background backdrop-blur-sm',
                large ? 'h-14 w-14' : 'h-10 w-10',
              )}
            >
              <Play className={cn('translate-x-px fill-current', large ? 'h-6 w-6' : 'h-4 w-4')} aria-hidden />
            </span>
          </span>
        )}
      </div>
    );
  }

  const isText = file.value === 'pdf' || file.value === 'document';
  const tiny = large ? 'text-[0.7rem]' : 'text-[0.5rem]';

  return (
    <div
      className={cn('relative flex aspect-[210/297] flex-col overflow-hidden bg-paper text-paper-foreground', className)}
      aria-hidden
    >
      {/* Bandeau de la matière */}
      <span className={cn('h-[3%] min-h-[3px] w-full shrink-0', subject.solid)} />

      <div className={cn('flex flex-1 flex-col', large ? 'p-[9%]' : 'p-[10%]')}>
        <div className="flex items-center justify-between gap-2">
          {examLabel ? (
            <>
              <span className={cn('truncate font-bold uppercase tracking-wider text-paper-foreground', tiny)}>
                {examLabel}
              </span>
              <span className={cn('shrink-0 font-semibold uppercase tracking-wider', subject.text, tiny)}>
                {subject.label}
              </span>
            </>
          ) : (
            <>
              <span className={cn('truncate font-semibold uppercase tracking-wider', subject.text, tiny)}>
                {subject.label}
              </span>
              <span className={cn('shrink-0 font-semibold text-paper-foreground/45', tiny)}>{file.label}</span>
            </>
          )}
        </div>

        {/* Un sujet d'examen s'ouvre sur un filet, comme l'en-tête d'une épreuve */}
        {examLabel && <span className="mt-[5%] h-px w-full bg-paper-foreground/30" />}

        <p
          className={cn(
            'mt-[8%] font-serif font-semibold leading-[1.15]',
            large ? 'line-clamp-5 text-[1.35rem]' : 'line-clamp-4 text-[0.78rem]',
          )}
        >
          {title}
        </p>

        {isText ? (
          <div className={cn('mt-[10%] flex flex-col', large ? 'gap-[7px]' : 'gap-[4px]')}>
            {LINES.map((width, index) =>
              width === 0 ? (
                <span key={index} className={large ? 'h-2' : 'h-1'} />
              ) : (
                <span
                  key={index}
                  className={cn('rounded-full bg-paper-line', large ? 'h-[5px]' : 'h-[3px]')}
                  style={{ width: `${width}%` }}
                />
              ),
            )}
          </div>
        ) : (
          <div className="grid flex-1 place-items-center">
            <span
              className={cn(
                'grid place-items-center rounded-full border border-paper-line',
                large ? 'h-20 w-20' : 'h-11 w-11',
              )}
            >
              {file.value === 'video' ? (
                <Play className={cn('translate-x-px fill-current text-paper-foreground/55', large ? 'h-8 w-8' : 'h-4 w-4')} />
              ) : (
                <FileIcon className={cn('text-paper-foreground/55', large ? 'h-8 w-8' : 'h-4 w-4')} />
              )}
            </span>
          </div>
        )}
      </div>

      {/* Coin corné, en haut à droite */}
      <span
        className={cn('absolute right-0 top-0', large ? 'h-6 w-6' : 'h-3.5 w-3.5')}
        style={{
          background:
            'linear-gradient(225deg, hsl(var(--background)) 0 50%, hsl(var(--paper-line)) 50% calc(50% + 1px), hsl(var(--paper)) calc(50% + 1px))',
        }}
      />
    </div>
  );
};

/**
 * Squelette d'une vignette pendant le chargement : même format A4, même
 * découpage (bandeau, en-tête, titre, lignes, coin corné), pour que la vraie
 * page vienne se poser exactement à sa place.
 */
export const DocumentThumbSkeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn('relative flex aspect-[210/297] flex-col overflow-hidden bg-paper', className)}>
    <span className="h-[3%] min-h-[3px] w-full shrink-0 bg-muted" />
    <div className="flex flex-1 animate-pulse flex-col p-[9%]">
      <div className="flex items-center justify-between gap-2">
        <span className="h-2 w-1/3 rounded-full bg-muted" />
        <span className="h-2 w-1/6 rounded-full bg-muted" />
      </div>
      <div className="mt-[9%] space-y-2">
        <span className="block h-3.5 w-11/12 rounded bg-muted" />
        <span className="block h-3.5 w-3/5 rounded bg-muted" />
      </div>
      <div className="mt-[11%] flex flex-col gap-[6px]">
        {LINES.map((width, index) =>
          width === 0 ? (
            <span key={index} className="h-2" />
          ) : (
            <span key={index} className="h-[5px] rounded-full bg-muted" style={{ width: `${width}%` }} />
          ),
        )}
      </div>
    </div>
    <span
      className="absolute right-0 top-0 h-6 w-6"
      style={{
        background:
          'linear-gradient(225deg, hsl(var(--background)) 0 50%, hsl(var(--paper-line)) 50% calc(50% + 1px), hsl(var(--paper)) calc(50% + 1px))',
      }}
    />
  </div>
);
