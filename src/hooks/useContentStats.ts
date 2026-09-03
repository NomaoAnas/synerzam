import { useEffect, useState } from 'react';
import { collection, documentId, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/services/firebase';

export interface ContentStats {
  viewsCount: number;
  downloadCount: number;
  likeCount: number;
}

export type ContentStatsMap = Record<string, ContentStats>;

const EMPTY: ContentStatsMap = {};

/** Firestore n'accepte que 30 valeurs par clause `in`. */
const CHUNK_SIZE = 30;

const chunk = <T,>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
};

/**
 * Charge les statistiques d'une liste de contenus en une poignée de requêtes.
 *
 * Chaque carte allait auparavant chercher ses propres compteurs : une grille de
 * douze documents déclenchait douze lectures, et créait au passage les documents
 * manquants — une écriture Firestore provoquée par un simple visiteur. Ici on
 * groupe les lectures et on n'écrit jamais.
 */
export const useContentStats = (
  collectionName: 'courseStatistics' | 'exerciseStatistics',
  ids: string[],
): ContentStatsMap => {
  const [stats, setStats] = useState<ContentStatsMap>(EMPTY);
  const key = ids.join(',');

  useEffect(() => {
    const wanted = key ? key.split(',') : [];
    if (wanted.length === 0) {
      setStats(EMPTY);
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const snapshots = await Promise.all(
          chunk(wanted, CHUNK_SIZE).map((group) =>
            getDocs(query(collection(db, collectionName), where(documentId(), 'in', group))),
          ),
        );

        if (cancelled) return;

        const next: ContentStatsMap = {};
        for (const snapshot of snapshots) {
          for (const document of snapshot.docs) {
            const data = document.data();
            next[document.id] = {
              viewsCount: data.viewsCount ?? 0,
              downloadCount: data.downloadCount ?? 0,
              likeCount: data.likeCount ?? 0,
            };
          }
        }
        setStats(next);
      } catch (error) {
        // Les compteurs sont un agrément : leur absence ne doit pas casser la liste.
        console.error('Chargement des statistiques impossible', error);
        if (!cancelled) setStats(EMPTY);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [collectionName, key]);

  return stats;
};
