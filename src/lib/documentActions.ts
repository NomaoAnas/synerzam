import { toast } from 'sonner';
import type { MediaItem } from '@/types';

import { t } from '@/i18n';
/** Forme minimale commune aux cours, exercices et corrections. */
export interface DocumentSource {
  mediaItems?: MediaItem[];
  mediaUrls?: string[];
  externalLinks?: string[];
  youtubeLinks?: string[];
  typeFile?: string;
  /** Raccourci quand on ne dispose que d'une URL. */
  directUrl?: string;
}

/** Première ressource ouvrable, en respectant l'ordre de préférence des sources. */
const primaryUrl = (source: DocumentSource): string | undefined =>
  source.directUrl ??
  source.mediaItems?.[0]?.url ??
  source.externalLinks?.[0] ??
  source.youtubeLinks?.[0] ??
  source.mediaUrls?.[0];

/** Fichier téléversé, seul cas où un vrai téléchargement est possible. */
const uploadedFile = (source: DocumentSource): { url: string; name?: string } | undefined => {
  if (source.directUrl) return { url: source.directUrl };
  const uploaded = source.mediaItems?.find((item) => item.sourceType === 'upload');
  if (uploaded) return { url: uploaded.url, name: uploaded.name };
  return source.mediaUrls?.[0] ? { url: source.mediaUrls[0] } : undefined;
};

/** Ouvre le document dans un nouvel onglet. */
export const openDocument = (source: DocumentSource): void => {
  const url = primaryUrl(source);
  if (!url) {
    toast.error(t('Aucun fichier associé à ce document'));
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
};

const triggerDownload = (url: string, filename: string) => {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
};

/**
 * Télécharge le document. Renvoie `true` si le téléchargement a démarré, de
 * sorte que l'appelant ne compte que les téléchargements réellement effectués.
 *
 * Les vidéos passent par un blob : sans cela, le navigateur les lit dans un
 * onglet au lieu de les enregistrer.
 */
export const downloadDocument = async (source: DocumentSource, fallbackName: string): Promise<boolean> => {
  const file = uploadedFile(source);

  if (!file) {
    const external = primaryUrl(source);
    if (external) {
      window.open(external, '_blank', 'noopener,noreferrer');
      return false;
    }
    toast.error(t('Aucun fichier à télécharger'));
    return false;
  }

  const filename = file.name || fallbackName || 'document';

  try {
    if (source.typeFile === 'video') {
      const response = await fetch(file.url);
      if (!response.ok) throw new Error(`Réponse ${response.status}`);
      const blobUrl = URL.createObjectURL(await response.blob());
      triggerDownload(blobUrl, filename);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } else {
      triggerDownload(file.url, filename);
    }
    toast.success(t('Téléchargement lancé'));
    return true;
  } catch (error) {
    console.error('Téléchargement impossible', error);
    toast.error(t('Le téléchargement a échoué'));
    return false;
  }
};

/** Partage natif si le navigateur le propose, copie du lien sinon. */
export const shareCurrentPage = async (title: string, description?: string): Promise<void> => {
  const url = window.location.href;

  if (navigator.share) {
    try {
      await navigator.share({ title, text: description?.slice(0, 120), url });
      return;
    } catch (error) {
      // Un partage annulé par l'utilisateur n'est pas une erreur à signaler.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    toast.success(t('Lien copié'));
  } catch {
    toast.error(t('Impossible de copier le lien'));
  }
};
