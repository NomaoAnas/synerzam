import type { MediaItem } from '@/types';

/** Les sources d'un document, sous leurs différents schémas d'enregistrement. */
export interface MediaSource {
  mediaItems?: MediaItem[];
  mediaUrls?: string[];
  externalLinks?: string[];
  youtubeLinks?: string[];
  /** Format déclaré du document : donne leur nature aux anciens `mediaUrls`. */
  typeFile?: string;
  /** Titre du document : nomme une source unique mieux que « Fichier 1 ». */
  title?: string;
}

/** Types que l'on sait afficher sur place à partir d'une simple URL. */
const PREVIEWABLE = new Set(['pdf', 'image', 'video', 'audio']);

export const hostname = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/**
 * Rassemble les sources d'un document en une liste unique.
 *
 * Les contenus ont été enregistrés selon plusieurs schémas au fil du temps —
 * `mediaItems` aujourd'hui, `mediaUrls`, `externalLinks` et `youtubeLinks`
 * auparavant. Tout est ramené ici à une seule forme.
 */
export const collectMedia = ({
  mediaItems,
  mediaUrls,
  externalLinks,
  youtubeLinks,
  typeFile,
  title,
}: MediaSource): MediaItem[] => {
  if (mediaItems?.length) return mediaItems;

  const total = (mediaUrls?.length ?? 0) + (externalLinks?.length ?? 0) + (youtubeLinks?.length ?? 0);
  const nameOf = (fallback: string) => (total === 1 && title ? title : fallback);
  // Une URL de stockage ne porte pas d'extension : le format déclaré au dépôt fait foi.
  const fileType = typeFile && PREVIEWABLE.has(typeFile) ? (typeFile as MediaItem['type']) : 'document';

  const collected: MediaItem[] = [];

  mediaUrls?.forEach((url, index) =>
    collected.push({
      id: `file-${index}`,
      sourceType: 'upload',
      url,
      name: nameOf(`Fichier ${index + 1}`),
      type: fileType,
    }),
  );

  externalLinks?.forEach((url, index) =>
    collected.push({ id: `link-${index}`, sourceType: 'external_link', url, name: nameOf(hostname(url)), type: 'link' }),
  );

  youtubeLinks?.forEach((url, index) =>
    collected.push({ id: `yt-${index}`, sourceType: 'youtube', url, name: nameOf(`Vidéo ${index + 1}`), type: 'video' }),
  );

  return collected;
};
