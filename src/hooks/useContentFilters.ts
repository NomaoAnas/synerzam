import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

export type SortOption = 'recent' | 'popular' | 'downloaded' | 'title';

export interface FilterState {
  search: string;
  discipline: string;
  fileType: string;
  sort: SortOption;
}

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'recent', label: 'Plus récents' },
  { value: 'popular', label: 'Plus consultés' },
  { value: 'downloaded', label: 'Plus téléchargés' },
  { value: 'title', label: 'Ordre alphabétique' },
];

const DEFAULTS: FilterState = { search: '', discipline: 'all', fileType: 'all', sort: 'recent' };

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
      search: params.get('q') ?? DEFAULTS.search,
      discipline: params.get('discipline') ?? DEFAULTS.discipline,
      fileType: params.get('format') ?? DEFAULTS.fileType,
      sort: (params.get('tri') as SortOption) ?? DEFAULTS.sort,
    }),
    [params],
  );

  const setFilter = useCallback(
    (key: keyof FilterState, value: string) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          const paramName = { search: 'q', discipline: 'discipline', fileType: 'format', sort: 'tri' }[key];
          if (!value || value === DEFAULTS[key]) next.delete(paramName);
          else next.set(paramName, value);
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
    (filters.fileType !== 'all' ? 1 : 0);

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
    .replace(/[\u0300-\u036f]/g, '');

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
    if (!term) return true;

    // La description est facultative dans les données : ne jamais la supposer présente.
    const haystack = normalize([item.title, item.description ?? '', item.teacherName ?? ''].join(' '));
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
