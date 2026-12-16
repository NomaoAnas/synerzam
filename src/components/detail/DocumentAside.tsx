import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Download,
  ExternalLink,
  Flag,
  Heart,
  Lock,
  MoreHorizontal,
  PlayCircle,
  Share2,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PdfReader } from '@/components/pdf/PdfReader';
import { usePdfDocument } from '@/components/pdf/usePdf';
import { collectMedia, hostname, type MediaSource } from '@/lib/media';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { courseEntry, entryPath, exerciseEntry, getKind, type DocumentKind, type LibraryEntry } from '@/lib/library';
import { formatCount, getDiscipline, getFileType, initials } from '@/lib/content';
import { resolveThumbnail } from '@/lib/thumbnails';
import type { DocumentFact } from '@/components/detail/DocumentPanels';
import type { MediaItem } from '@/types';
import { cn } from '@/lib/utils';

import { plural, t } from '@/i18n';
interface DocumentAsideProps {
  id: string;
  kind: DocumentKind;
  source: MediaSource;
  canAccess: boolean;
  isPrivate?: boolean;
  isDownloadable?: boolean;
  isLiked?: boolean;
  likes?: number;
  downloads?: number;
  /** Repères propres au document : matière, épreuve, auteur du livre… */
  facts: DocumentFact[];
  author: { id: string; name: string; avatar?: string };
  onUnlock: () => void;
  onDownload: () => void;
  onLike: () => void;
  onShare?: () => void;
  onOpen?: () => void;
  onReport?: () => void;
}

interface PrimaryAction {
  label: string;
  icon: LucideIcon;
  run: () => void;
  /** Sous le bouton : où mène le geste. */
  hint?: string;
}

/** Nombre de pages d'un PDF, lu sur le document déjà ouvert par l'aperçu. */
const PageCount = ({ url }: { url: string }) => {
  const { doc } = usePdfDocument(url);
  return doc ? <span className="font-numeric">{doc.numPages}</span> : <span className="text-muted-foreground">…</span>;
};

/**
 * Colonne de droite d'une fiche, à la façon des plateformes de documents :
 * le geste qui convient à ce document (lire, regarder, ouvrir, télécharger),
 * ses repères, puis la personne qui l'a partagé et ses autres documents.
 */
export const DocumentAside = ({
  id,
  kind,
  source,
  canAccess,
  isPrivate,
  isDownloadable,
  isLiked,
  likes = 0,
  downloads = 0,
  facts,
  author,
  onUnlock,
  onDownload,
  onLike,
  onShare,
  onOpen,
  onReport,
}: DocumentAsideProps) => {
  const [reader, setReader] = useState<MediaItem | null>(null);
  const items = useMemo(() => collectMedia(source), [source]);
  const main = items[0];
  const kindMeta = getKind(kind);
  const isUpload = main?.sourceType === 'upload';
  const pdf = items.find((item) => item.type === 'pdf');

  const primary: PrimaryAction | null = useMemo(() => {
    if (!main) return null;
    if (main.sourceType === 'youtube')
      return {
        label: t('Regarder sur YouTube'),
        icon: PlayCircle,
        run: () => window.open(main.url, '_blank', 'noopener,noreferrer'),
        hint: t('La vidéo se lit aussi sur cette page'),
      };
    if (main.sourceType === 'external_link')
      return {
        label: t('Ouvrir le lien'),
        icon: ExternalLink,
        run: () => window.open(main.url, '_blank', 'noopener,noreferrer'),
        hint: hostname(main.url),
      };
    if (main.type === 'pdf') return { label: t('Lire le document'), icon: BookOpen, run: () => setReader(main) };
    if (isDownloadable) return { label: t('Télécharger'), icon: Download, run: onDownload };
    return {
      label: t('Ouvrir le document'),
      icon: ExternalLink,
      run: () => window.open(main.url, '_blank', 'noopener,noreferrer'),
    };
  }, [main, isDownloadable, onDownload]);

  // Télécharger reste proposé à côté de la lecture, seulement pour un fichier déposé.
  const showDownload = canAccess && isDownloadable && isUpload && primary?.label !== t('Télécharger');

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-warm" aria-label={t('Ce document')}>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <kindMeta.icon className="h-4 w-4 text-primary" aria-hidden />
          {main?.sourceType === 'youtube' ? t('{{label}} · vidéo', { label: kindMeta.label }) : main?.sourceType === 'external_link' ? t('{{label}} · lien', { label: kindMeta.label }) : kindMeta.label}
        </p>

        <div className="mt-4 space-y-2">
          {!canAccess && isPrivate ? (
            <Button onClick={onUnlock} className="h-12 w-full rounded-full text-base">
              <Lock className="h-4 w-4" aria-hidden />
              {t('Saisir le code d\'accès')}
            </Button>
          ) : primary ? (
            <>
              <Button onClick={primary.run} className="h-12 w-full rounded-full text-base">
                <primary.icon className="h-5 w-5" aria-hidden />
                {primary.label}
              </Button>
              {primary.hint && <p className="truncate text-center text-xs text-muted-foreground">{primary.hint}</p>}
            </>
          ) : null}

          {showDownload && (
            <Button variant="outline" onClick={onDownload} className="h-11 w-full rounded-full">
              <Download className="h-4 w-4" aria-hidden />
              {t('Télécharger')}
            </Button>
          )}
          {canAccess && isUpload && !isDownloadable && (
            <p className="text-center text-xs text-muted-foreground">{t('Lecture en ligne seulement')}</p>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Button
            variant="outline"
            onClick={onLike}
            aria-pressed={isLiked}
            aria-label={isLiked ? t('Retirer des favoris') : t('Aimer ce document')}
            className="h-10 flex-1 rounded-full"
          >
            <Heart className={cn('h-4 w-4', isLiked && 'fill-current text-primary')} aria-hidden />
            <span className="font-numeric">{formatCount(likes)}</span>
          </Button>
          {onShare && (
            <Button variant="outline" onClick={onShare} className="h-10 flex-1 rounded-full">
              <Share2 className="h-4 w-4" aria-hidden />
              {t('Partager')}
            </Button>
          )}
          {(onOpen || onReport) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t('Plus d\'actions')} className="h-10 w-10 shrink-0 rounded-full">
                  <MoreHorizontal className="h-5 w-5" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                {onOpen && (
                  <DropdownMenuItem onClick={onOpen}>
                    <ExternalLink className="h-4 w-4" aria-hidden />
                    {t('Ouvrir dans un nouvel onglet')}
                  </DropdownMenuItem>
                )}
                {onReport && (
                  <DropdownMenuItem onClick={onReport} className="text-destructive focus:text-destructive">
                    <Flag className="h-4 w-4" aria-hidden />
                    {t('Signaler ce document')}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <dl className="mt-5 divide-y divide-border border-t border-border text-sm">
          {facts.map(({ label, value }) => (
            <Fact key={label} label={label}>
              {value}
            </Fact>
          ))}
          {canAccess && pdf && (
            <Fact label={t('Pages')}>
              <PageCount url={pdf.url} />
            </Fact>
          )}
          {isUpload && isDownloadable && (
            <Fact label={t('Téléchargements')}>
              <span className="font-numeric">{formatCount(downloads)}</span>
            </Fact>
          )}
        </dl>
      </section>

      {/* Sur mobile, l'auteur passe sous le document (voir AuthorCard dans la page). */}
      <div className="hidden lg:block">
        <AuthorCard id={id} author={author} />
      </div>

      {reader && (
        <PdfReader
          url={reader.url}
          name={reader.name}
          onClose={() => setReader(null)}
          onDownload={isDownloadable && reader.sourceType === 'upload' ? onDownload : undefined}
        />
      )}
    </div>
  );
};

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-2.5">
    <dt className="shrink-0 text-muted-foreground">{label}</dt>
    <dd className="min-w-0 truncate text-right font-semibold">{children}</dd>
  </div>
);

/** La personne qui a partagé le document, et trois autres de ses documents. */
export const AuthorCard = ({ id, author }: { id: string; author: DocumentAsideProps['author'] }) => {
  const { courses, books, fetchPublicCourses } = useCourseStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
  }, [fetchPublicCourses, fetchPublicExercises]);

  const theirs: LibraryEntry[] = useMemo(
    () =>
      [...courses.map(courseEntry), ...books.map(courseEntry), ...exercises.map(exerciseEntry)].filter(
        (entry) => entry.doc.teacherId === author.id && entry.doc.visibility !== 'private',
      ),
    [courses, books, exercises, author.id],
  );
  const others = theirs.filter((entry) => entry.id !== id).slice(0, 3);
  const count = theirs.length;

  return (
    <section className="rounded-2xl border border-border bg-card p-5" aria-labelledby="partage-par">
      <h2 id="partage-par" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {t('Partagé par')}
      </h2>
      <Link to={`/profile/${author.id}`} className="group mt-3 flex items-center gap-3">
        <Avatar className="h-11 w-11 border border-border">
          <AvatarImage src={author.avatar} alt="" />
          <AvatarFallback className="bg-secondary text-sm font-semibold text-secondary-foreground">
            {initials(author.name)}
          </AvatarFallback>
        </Avatar>
        <span className="min-w-0">
          <span className="block truncate font-semibold transition-colors group-hover:text-primary">{author.name}</span>
          {count > 0 && (
            <span className="block text-sm text-muted-foreground">
              {plural(count, '{{count}} document partagé', '{{count}} documents partagés')}
            </span>
          )}
        </span>
      </Link>

      {others.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-semibold">{t('Du même auteur')}</h3>
          <ul className="mt-3 space-y-3">
            {others.map((entry) => (
              <li key={entry.id}>
                <Link to={entryPath(entry)} className="group flex items-start gap-3">
                  <MiniThumb entry={entry} />
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-medium leading-snug transition-colors group-hover:text-primary">
                      {entry.doc.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{getKind(entry.kind).label}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <Button asChild variant="outline" className="mt-5 h-10 w-full rounded-full">
        <Link to={`/profile/${author.id}`}>{t('Voir le profil')}</Link>
      </Button>
    </section>
  );
};

/**
 * Miniature d'une ligne « Du même auteur » : la première page ou l'image du
 * document, sinon l'icône de son format sur la teinte de sa matière.
 */
const MiniThumb = ({ entry }: { entry: LibraryEntry }) => {
  const [failed, setFailed] = useState(false);
  const thumbnail = resolveThumbnail(entry.doc);
  const subject = getDiscipline(entry.doc.discipline);
  const FileIcon = getFileType(entry.doc.typeFile).icon;

  return (
    <span
      className={cn(
        'grid h-14 w-11 shrink-0 place-items-center overflow-hidden rounded-md border border-border',
        thumbnail && !failed ? 'bg-muted' : subject.soft,
      )}
    >
      {thumbnail && !failed ? (
        <img
          src={thumbnail.url}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn('h-full w-full', thumbnail.kind === 'page' ? 'object-cover object-top' : 'object-cover')}
        />
      ) : (
        <FileIcon className="h-5 w-5" aria-hidden />
      )}
    </span>
  );
};
