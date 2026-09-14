import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

export type SortOption = 'recent' | 'popular' | 'downloaded' | 'title';

export interface FilterState {
  search: string;
  discipline: string;
  fileType: string;
  /** Sujets d'examen seulement : type d'épreuve (bac, concours…). */
  examType: string;
  /** Sujets d'examen seulement : année de l'épreuve. */
  year: string;
  /** Ouvrages seulement : livre, dictionnaire, œuvre, mémoire, modèle… */
  bookType: string;
  sort: SortOption;
}

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'recent', label: 'Plus récents' },
  { value: 'popular', label: 'Plus consultés' },
  { value: 'downloaded', label: 'Plus téléchargés' },
  { value: 'title', label: 'Ordre alphabétique' },
];

const DEFAULTS: FilterState = {
  search: '',
  discipline: 'all',
  fileType: 'all',
  examType: 'all',
  year: 'all',
  bookType: 'all',
  sort: 'recent',
};

/** Nom de chaque filtre dans l'URL — en français, puisque l'adresse se partage. */
const PARAMS: Record<keyof FilterState, string> = {
  search: 'q',
  discipline: 'discipline',
  fileType: 'format',
  examType: 'examen',
  year: 'annee',
  bookType: 'type',
  sort: 'tri',
};

/**
 * Filtres de liste adossés à l'URL.
 *
 * Passer par les paramètres d'URL rend un résultat filtré partageable et
 * permet aux liens « Mathématiques » du site d'arriver déjà filtrés.
 */
export const useContentFilters = () => {
  const [params, setParams] = useSearchParams();

  const filters: FilterState = useMemo(
    () => ({
      search: params.get(PARAMS.search) ?? DEFAULTS.search,
      discipline: params.get(PARAMS.discipline) ?? DEFAULTS.discipline,
      fileType: params.get(PARAMS.fileType) ?? DEFAULTS.fileType,
      examType: params.get(PARAMS.examType) ?? DEFAULTS.examType,
      year: params.get(PARAMS.year) ?? DEFAULTS.year,
      bookType: params.get(PARAMS.bookType) ?? DEFAULTS.bookType,
      sort: (params.get(PARAMS.sort) as SortOption) ?? DEFAULTS.sort,
    }),
    [params],
  );

  const setFilter = useCallback(
    (key: keyof FilterState, value: string) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (!value || value === DEFAULTS[key]) next.delete(PARAMS[key]);
          else next.set(PARAMS[key], value);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const reset = useCallback(() => setParams(new URLSearchParams(), { replace: true }), [setParams]);

  const activeCount =
    (filters.search ? 1 : 0) +
    (filters.discipline !== 'all' ? 1 : 0) +
    (filters.fileType !== 'all' ? 1 : 0) +
    (filters.examType !== 'all' ? 1 : 0) +
    (filters.year !== 'all' ? 1 : 0) +
    (filters.bookType !== 'all' ? 1 : 0);

  return { filters, setFilter, reset, activeCount };
};

interface Filterable {
  title: string;
  description?: string;
  discipline?: string;
  typeFile?: string;
  teacherName?: string;
  publishedAt?: string;
  createdAt?: string;
  exam?: { type?: string; year?: number };
  book?: { type?: string; author?: string; publisher?: string };
}

interface ApplyOptions<T> {
  items: T[];
  filters: FilterState;
  /** Compteurs déjà chargés, pour les tris par consultation ou téléchargement. */
  stats?: Record<string, { viewsCount: number; downloadCount: number }>;
}

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    // Retire les accents décomposés par NFD : « évaluation » trouve « evaluation »
    .replace(/[̀-ͯ]/g, '');

/** Filtre puis trie une liste de documents selon l'état courant. */
export const applyFilters = <T extends Filterable & { id: string }>({
  items,
  filters,
  stats = {},
}: ApplyOptions<T>): T[] => {
  const term = normalize(filters.search.trim());

  const filtered = items.filter((item) => {
    if (filters.discipline !== 'all' && item.discipline !== filters.discipline) return false;
    if (filters.fileType !== 'all' && item.typeFile !== filters.fileType) return false;
    if (filters.examType !== 'all' && item.exam?.type !== filters.examType) return false;
    if (filters.year !== 'all' && String(item.exam?.year ?? '') !== filters.year) return false;
    if (filters.bookType !== 'all' && (item.book?.type ?? 'autre') !== filters.bookType) return false;
    if (!term) return true;

    // La description est facultative dans les données : ne jamais la supposer présente.
    // Un ouvrage se retrouve aussi par son auteur ou son éditeur.
    const haystack = normalize(
      [
        item.title,
        item.description ?? '',
        item.teacherName ?? '',
        item.book?.author ?? '',
        item.book?.publisher ?? '',
      ].join(' '),
    );
    return haystack.includes(term);
  });

  const dateOf = (item: T) => new Date(item.publishedAt || item.createdAt || 0).getTime();

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'popular':
        return (stats[b.id]?.viewsCount ?? 0) - (stats[a.id]?.viewsCount ?? 0) || dateOf(b) - dateOf(a);
      case 'downloaded':
        return (stats[b.id]?.downloadCount ?? 0) - (stats[a.id]?.downloadCount ?? 0) || dateOf(b) - dateOf(a);
      case 'title':
        return a.title.localeCompare(b.title, 'fr');
      default:
        return dateOf(b) - dateOf(a);
    }
  });
};
