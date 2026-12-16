import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  clearDraft,
  loadDraft,
  loadDraftFiles,
  saveDraft,
  saveDraftFiles,
  type DraftFiles,
  type DraftKind,
} from '@/lib/publishDraft';

import { t } from '@/i18n';
interface PublishDraftOptions<T> {
  kind: DraftKind;
  open: boolean;
  /** Saisie à conserver, sérialisable en JSON. */
  snapshot: T;
  /** Fichiers choisis, conservés à part. */
  files: DraftFiles;
  /** Faux tant que le formulaire est vierge : rien n'est enregistré. */
  hasContent: boolean;
  onRestore: (snapshot: T, files: DraftFiles) => void;
  /** « Tout effacer », proposé avec l'annonce de la restauration. */
  onDiscard: () => void;
}

/**
 * Met un formulaire de publication à l'abri d'une actualisation : la saisie
 * est enregistrée au fil de l'eau et restaurée à l'ouverture suivante.
 */
export function usePublishDraft<T>({
  kind,
  open,
  snapshot,
  files,
  hasContent,
  onRestore,
  onDiscard,
}: PublishDraftOptions<T>) {
  const [ready, setReady] = useState(false);
  const callbacks = useRef({ onRestore, onDiscard });
  callbacks.current = { onRestore, onDiscard };

  // À l'ouverture : restaurer le brouillon s'il existe, et seulement ensuite
  // commencer à enregistrer, pour ne pas l'écraser par un formulaire vide.
  useEffect(() => {
    if (!open) {
      setReady(false);
      return;
    }
    const saved = loadDraft<T>(kind);
    if (!saved) {
      setReady(true);
      return;
    }
    let cancelled = false;
    loadDraftFiles(kind).then((storedFiles) => {
      if (cancelled) return;
      callbacks.current.onRestore(saved, storedFiles);
      setReady(true);
      toast.info(t('Brouillon restauré'), {
        description: t('Votre saisie a été retrouvée telle que vous l’aviez laissée.'),
        action: {
          label: t('Tout effacer'),
          onClick: () => {
            clearDraft(kind);
            callbacks.current.onDiscard();
          },
        },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [open, kind]);

  const serialized = JSON.stringify(snapshot);
  useEffect(() => {
    if (!open || !ready) return;
    const timer = setTimeout(() => {
      if (hasContent) saveDraft(kind, JSON.parse(serialized));
      else clearDraft(kind);
    }, 400);
    return () => clearTimeout(timer);
  }, [open, ready, hasContent, kind, serialized]);

  useEffect(() => {
    if (!open || !ready || !hasContent) return;
    void saveDraftFiles(kind, files);
  }, [open, ready, hasContent, kind, files]);
}
