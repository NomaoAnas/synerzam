import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FILTER_KEYS,
  LIBRARY_PARAMS,
  type FilterKey,
  type FilterState,
  type SortOption,
} from '@/lib/library';

const readList = (value: string | null): string[] => (value ? value.split(',').filter(Boolean) : []);

/**
 * Filtres de la bibliothèque, gardés dans l'adresse de la page.
 *
 * Une liste filtrée se partage alors telle quelle, le bouton « retour » du
 * navigateur défait le dernier choix, et les liens du site arrivent déjà
 * cochés.
 */
export const useLibraryFilters = () => {
  const [params, setParams] = useSearchParams();

  const filters: FilterState = useMemo(
    () => ({
      search: params.get(LIBRARY_PARAMS.search) ?? '',
      sort: (params.get(LIBRARY_PARAMS.sort) as SortOption) ?? 'recent',
      kinds: readList(params.get(LIBRARY_PARAMS.kinds)),
      disciplines: readList(params.get(LIBRARY_PARAMS.disciplines)),
      formats: readList(params.get(LIBRARY_PARAMS.formats)),
      examTypes: readList(params.get(LIBRARY_PARAMS.examTypes)),
      years: readList(params.get(LIBRARY_PARAMS.years)),
      bookTypes: readList(params.get(LIBRARY_PARAMS.bookTypes)),
    }),
    [params],
  );

  const write = useCallback(
    (key: FilterKey | 'search' | 'sort', value: string | string[]) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          const text = Array.isArray(value) ? value.join(',') : value;
          // L'adresse ne garde que ce qui s'écarte de la liste par défaut.
          if (!text || (key === 'sort' && text === 'recent')) next.delete(LIBRARY_PARAMS[key]);
          else next.set(LIBRARY_PARAMS[key], text);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  /** Coche ou décoche une valeur. */
  const toggle = useCallback(
    (key: FilterKey, value: string) => {
      const current = filters[key];
      write(key, current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value]);
    },
    [filters, write],
  );

  const setSearch = useCallback((value: string) => write('search', value), [write]);
  const setSort = useCallback((value: string) => write('sort', value), [write]);
  const clear = useCallback((key: FilterKey) => write(key, []), [write]);
  const reset = useCallback(() => setParams(new URLSearchParams(), { replace: true }), [setParams]);

  const activeCount =
    (filters.search ? 1 : 0) + FILTER_KEYS.reduce((total, key) => total + filters[key].length, 0);

  return { filters, toggle, setSearch, setSort, clear, reset, activeCount };
};
