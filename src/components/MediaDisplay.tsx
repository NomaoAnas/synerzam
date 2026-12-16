import { useMemo, useState } from 'react';
import { Download, ExternalLink, FileX2, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VideoPlayer } from './VideoPlayer';
import { FileViewerModal } from './FileViewerModal';
import { PdfPreview } from './pdf/PdfPreview';
import { PdfReader } from './pdf/PdfReader';
import { getFileType } from '@/lib/content';
import { collectMedia, hostname } from '@/lib/media';
import type { MediaItem } from '@/types';

import { t } from '@/i18n';
interface MediaDisplayProps {
  mediaItems?: MediaItem[];
  externalLinks?: string[];
  youtubeLinks?: string[];
  mediaUrls?: string[];
  isDownloadable?: boolean;
  canAccess: boolean;
  onDownload?: (url: string, name: string) => void;
  /** Format déclaré du document : donne leur nature aux anciens `mediaUrls`. */
  typeFile?: string;
  /** Titre du document : nomme une source unique mieux que « Fichier 1 ». */
  title?: string;
}

/** Transforme une URL YouTube, quelle que soit sa forme, en URL d'intégration. */
const toEmbedUrl = (url: string): string => {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([^&?\s]+)/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : url;
};

export function MediaDisplay(props: MediaDisplayProps) {
  const { isDownloadable, canAccess, onDownload } = props;
  const [viewerFile, setViewerFile] = useState<{ url: string; name: string; type: string } | null>(null);
  // PDF ouvert en plein écran, toutes pages.
  const [readerFile, setReaderFile] = useState<MediaItem | null>(null);

  const items = useMemo(() => collectMedia(props), [props]);

  if (items.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-dashed border-border bg-surface/60 p-5 text-sm text-muted-foreground">
        <FileX2 className="h-5 w-5 shrink-0" aria-hidden />
        {t('Aucun fichier n\'est associé à ce document.')}
      </div>
    );
  }

  const openItem = (item: MediaItem) => {
    if (!canAccess) return;
    if (item.type === 'pdf') {
      setReaderFile(item);
      return;
    }
    if (item.type === 'document') {
      setViewerFile({ url: item.url, name: item.name, type: item.type ?? 'document' });
      return;
    }
    window.open(item.url, '_blank', 'noopener,noreferrer');
  };

  const download = (item: MediaItem) => {
    if (!canAccess || !isDownloadable) return;
    onDownload?.(item.url, item.name);
  };

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const file = getFileType(item.type);
        const Icon = item.sourceType === 'youtube' ? PlayCircle : file.icon;
        const isPdf = item.type === 'pdf';
        const isUploadedVideo = item.type === 'video' && item.sourceType === 'upload';

        return (
          <figure key={item.id} className="overflow-hidden rounded-lg border border-border bg-card">
            <figcaption className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
              <span className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{item.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {item.sourceType === 'external_link'
                      ? t('Lien externe · {{url}}', { url: hostname(item.url) })
                      : item.sourceType === 'youtube'
                        ? t('Vidéo YouTube')
                        : file.label}
                  </span>
                </span>
              </span>

              {canAccess && (
                <span className="flex shrink-0 gap-2">
                  {!isUploadedVideo && (
                    <Button size="sm" variant="outline" onClick={() => openItem(item)}>
                      <ExternalLink className="h-4 w-4" aria-hidden />
                      {t('Ouvrir')}
                    </Button>
                  )}
                  {isDownloadable && item.sourceType === 'upload' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => download(item)}
                      aria-label={t('Télécharger {{name}}', { name: item.name })}
                    >
                      <Download className="h-4 w-4" aria-hidden />
                    </Button>
                  )}
                </span>
              )}
            </figcaption>

            {canAccess && (
              <>
                {/* Les deux premières pages sur place ; le document entier s'ouvre en plein écran. */}
                {isPdf && (
                  <div className="bg-surface">
                    <PdfPreview url={item.url} name={item.name} onOpen={() => openItem(item)} />
                  </div>
                )}

                {item.sourceType === 'youtube' && (
                  <div className="aspect-video w-full bg-foreground/5">
                    <iframe
                      src={toEmbedUrl(item.url)}
                      className="h-full w-full"
                      title={item.name}
                      allowFullScreen
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    />
                  </div>
                )}

                {isUploadedVideo && <VideoPlayer src={item.url} title={item.name} className="aspect-video" />}

                {item.type === 'image' && (
                  <img src={item.url} alt={item.name} loading="lazy" className="w-full bg-muted object-contain" />
                )}

                {item.type === 'audio' && (
                  <div className="p-4">
                    <audio src={item.url} controls className="w-full" />
                  </div>
                )}
              </>
            )}
          </figure>
        );
      })}

      {readerFile && (
        <PdfReader
          url={readerFile.url}
          name={readerFile.name}
          onClose={() => setReaderFile(null)}
          onDownload={
            isDownloadable && canAccess && readerFile.sourceType === 'upload'
              ? () => onDownload?.(readerFile.url, readerFile.name)
              : undefined
          }
        />
      )}

      {viewerFile && (
        <FileViewerModal
          open
          onOpenChange={(open) => !open && setViewerFile(null)}
          fileUrl={viewerFile.url}
          fileName={viewerFile.name}
          fileType={viewerFile.type}
          isDownloadable={isDownloadable && canAccess}
          onDownload={() => onDownload?.(viewerFile.url, viewerFile.name)}
        />
      )}
    </div>
  );
}
