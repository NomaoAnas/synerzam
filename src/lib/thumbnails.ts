import { appwriteService } from '@/services/appwrite';
import type { MediaItem } from '@/types';

/**
 * Vignettes des documents.
 *
 * Comme sur les grandes plateformes documentaires, la vignette d'un PDF est sa
 * première page, rendue en image **une seule fois, au dépôt**, puis stockée
 * dans `mainImageUrl`. Les listes n'affichent ainsi que de petites images.
 *
 * On ne rend pas les PDF à la volée dans les listes : Appwrite n'expose pas
 * l'en-tête `Accept-Ranges` au navigateur, pdf.js ne peut donc pas lire la
 * seule première page et télécharge le fichier entier — plusieurs dizaines de
 * mégaoctets pour une grille.
 */

export type ThumbnailKind = 'page' | 'image' | 'video';

export interface Thumbnail {
  url: string;
  kind: ThumbnailKind;
}

interface ThumbnailSource {
  mainImageUrl?: string;
  mediaItems?: MediaItem[];
  youtubeLinks?: string[];
  externalLinks?: string[];
}

const YOUTUBE_ID = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/;

const youtubeThumbnail = (url?: string): string | undefined => {
  const id = url?.match(YOUTUBE_ID)?.[1];
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined;
};

/** Meilleure vignette disponible pour un document, sans aucun calcul. */
export const resolveThumbnail = (source: ThumbnailSource): Thumbnail | null => {
  if (source.mainImageUrl) return { url: source.mainImageUrl, kind: 'page' };

  const image = source.mediaItems?.find((item) => item.type === 'image');
  if (image) return { url: image.url, kind: 'image' };

  const video =
    source.mediaItems?.find((item) => item.sourceType === 'youtube')?.url ??
    source.youtubeLinks?.[0] ??
    source.externalLinks?.find((link) => YOUTUBE_ID.test(link));
  const videoThumb = youtubeThumbnail(video);
  if (videoThumb) return { url: videoThumb, kind: 'video' };

  return null;
};

/* ------------------------------------------------------------------
   Rendu de la première page d'un PDF
   pdf.js pèse lourd : il n'est chargé qu'au moment de générer une
   vignette (dépôt d'un document, ou rattrapage par son auteur).
   ------------------------------------------------------------------ */

type PdfSource = File | Blob | string;

/** pdf.js et son worker, chargés à la demande (ils pèsent lourd). */
export const loadPdfJs = async () => {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs;
};

/**
 * Rend la première page en image JPEG.
 * `width` est la largeur de la vignette en pixels — 480 suffit à un affichage
 * net jusqu'à 240 px sur écran haute densité.
 */
export const renderPdfFirstPage = async (
  source: PdfSource,
  width = 480,
): Promise<{ blob: Blob; pages: number }> => {
  const pdfjs = await loadPdfJs();
  const task =
    typeof source === 'string'
      ? pdfjs.getDocument({ url: source })
      : pdfjs.getDocument({ data: new Uint8Array(await source.arrayBuffer()) });

  const pdf = await task.promise;
  try {
    const page = await pdf.getPage(1);
    const scale = width / page.getViewport({ scale: 1 }).width;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas indisponible');

    // Fond blanc explicite : sans lui, les zones transparentes du PDF
    // deviennent noires une fois converties en JPEG.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: context, viewport }).promise;

    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Conversion impossible'))), 'image/jpeg', 0.85),
    );
    return { blob, pages: pdf.numPages };
  } finally {
    await pdf.destroy();
  }
};

/** Génère la vignette d'un PDF et la téléverse. Renvoie son URL publique. */
export const createPdfThumbnail = async (source: PdfSource, baseName: string): Promise<string> => {
  const { blob } = await renderPdfFirstPage(source);
  const safeName = baseName.replace(/[^\w-]+/g, '-').slice(0, 60) || 'document';
  const file = new File([blob], `${safeName}-apercu.jpg`, { type: 'image/jpeg' });
  const { fileUrl } = await appwriteService.uploadFile(file);
  return fileUrl;
};

/** URL du premier PDF téléversé d'un document, s'il y en a un. */
export const firstUploadedPdf = (source: {
  typeFile?: string;
  mediaItems?: MediaItem[];
  mediaUrls?: string[];
}): string | undefined => {
  const uploaded = source.mediaItems?.find(
    (item) => item.sourceType === 'upload' && (item.type === 'pdf' || (!item.type && source.typeFile === 'pdf')),
  );
  if (uploaded) return uploaded.url;
  return source.typeFile === 'pdf' ? source.mediaUrls?.[0] : undefined;
};
