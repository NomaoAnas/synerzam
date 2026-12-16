import { ReactNode, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { DISCIPLINES, FILE_TYPES } from '@/lib/content';
import { EXAM_TYPES } from '@/lib/exams';
import { BOOK_TYPES } from '@/lib/books';
import { countFor, KINDS, type FilterKey, type FilterState, type LibraryEntry } from '@/lib/library';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
interface LibraryFiltersProps {
  /** Tout le fonds : les décomptes se calculent dessus. */
  entries: LibraryEntry[];
  filters: FilterState;
  onToggle: (key: FilterKey, value: string) => void;
  onSearch: (value: string) => void;
  onClear: (key: FilterKey) => void;
  className?: string;
}

/**
 * Filtres de la bibliothèque.
 *
 * Tout se coche, et plusieurs cases d'un même groupe s'additionnent : trois
 * matières et deux formats donnent une liste, pas cinq pages. Chaque case
 * annonce le nombre de documents qu'elle ajoute, et seules les cases qui
 * mènent à des documents sont proposées — jamais un filtre vers une liste vide.
 */
export const LibraryFilters = ({ entries, filters, onToggle, onSearch, onClear, className }: LibraryFiltersProps) => {
  const [term, setTerm] = useState(filters.search);

  // Recherche différée : filtrer à chaque frappe ferait sautiller la grille.
  useEffect(() => setTerm(filters.search), [filters.search]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (term !== filters.search) onSearch(term);
    }, 250);
    return () => clearTimeout(timer);
  }, [term]); // eslint-disable-line react-hooks/exhaustive-deps

  const counts: Record<FilterKey, Record<string, number>> = {
    kinds: countFor(entries, filters, 'kinds'),
    disciplines: countFor(entries, filters, 'disciplines'),
    formats: countFor(entries, filters, 'formats'),
    examTypes: countFor(entries, filters, 'examTypes'),
    years: countFor(entries, filters, 'years'),
    bookTypes: countFor(entries, filters, 'bookTypes'),
  };

  /** Une case reste visible si elle est cochée, même devenue vide. */
  const visible = <T extends { value: string }>(key: FilterKey, options: T[]): T[] =>
    options.filter((option) => counts[key][option.value] || filters[key].includes(option.value));

  const kinds = visible('kinds', KINDS);
  const disciplines = visible('disciplines', DISCIPLINES);
  const formats = visible('formats', FILE_TYPES);
  const examTypes = visible('examTypes', EXAM_TYPES);
  const bookTypes = visible('bookTypes', BOOK_TYPES);
  const years = [...new Set([...Object.keys(counts.years), ...filters.years])].sort((a, b) => Number(b) - Number(a));

  return (
    <aside className={cn('space-y-6', className)} aria-label={t('Filtres')}>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder={t('Titre, auteur, mot-clé…')}
          aria-label={t('Rechercher dans la bibliothèque')}
          className="h-9 bg-surface pl-9"
        />
      </div>

      {kinds.length > 1 && (
        <Group title={t('Type de document')} selected={filters.kinds.length} onClear={() => onClear('kinds')}>
          {kinds.map(({ value, plural, icon: Icon }) => (
            <Row
              key={value}
              checked={filters.kinds.includes(value)}
              onChange={() => onToggle('kinds', value)}
              label={plural}
              count={counts.kinds[value] ?? 0}
              leading={<Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />}
            />
          ))}
        </Group>
      )}

      {disciplines.length > 0 && (
        <Group title={t('Matière')} selected={filters.disciplines.length} onClear={() => onClear('disciplines')}>
          {disciplines.map(({ value, label, solid }) => (
            <Row
              key={value}
              checked={filters.disciplines.includes(value)}
              onChange={() => onToggle('disciplines', value)}
              label={label}
              count={counts.disciplines[value] ?? 0}
              leading={<span className={cn('h-2 w-2 shrink-0 rounded-full', solid)} aria-hidden />}
            />
          ))}
        </Group>
      )}

      {formats.length > 0 && (
        <Group title={t('Format')} selected={filters.formats.length} onClear={() => onClear('formats')}>
          {formats.map(({ value, label, icon: Icon }) => (
            <Row
              key={value}
              checked={filters.formats.includes(value)}
              onChange={() => onToggle('formats', value)}
              label={label}
              count={counts.formats[value] ?? 0}
              leading={<Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />}
            />
          ))}
        </Group>
      )}

      {/* Les deux groupes suivants n'existent que si le fonds contient des sujets */}
      {examTypes.length > 0 && (
        <Group title={t('Épreuve')} selected={filters.examTypes.length} onClear={() => onClear('examTypes')}>
          {examTypes.map(({ value, label }) => (
            <Row
              key={value}
              checked={filters.examTypes.includes(value)}
              onChange={() => onToggle('examTypes', value)}
              label={label}
              count={counts.examTypes[value] ?? 0}
            />
          ))}
        </Group>
      )}

      {years.length > 0 && (
        <div>
          <GroupTitle title={t('Année')} selected={filters.years.length} onClear={() => onClear('years')} />
          <ul className="flex flex-wrap gap-1.5">
            {years.map((year) => {
              const checked = filters.years.includes(year);
              return (
                <li key={year}>
                  <button
                    type="button"
                    onClick={() => onToggle('years', year)}
                    aria-pressed={checked}
                    className={cn(
                      'inline-flex h-7 items-center gap-1 rounded-full border px-2.5 font-numeric text-xs font-medium transition-colors',
                      checked
                        ? 'border-transparent bg-foreground text-background'
                        : 'border-border text-foreground/85 hover:bg-muted',
                    )}
                  >
                    {year}
                    <span className={checked ? 'text-background/70' : 'text-muted-foreground'}>
                      {counts.years[year] ?? 0}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {bookTypes.length > 0 && (
        <Group title={t('Type d\'ouvrage')} selected={filters.bookTypes.length} onClear={() => onClear('bookTypes')}>
          {bookTypes.map(({ value, short }) => (
            <Row
              key={value}
              checked={filters.bookTypes.includes(value)}
              onChange={() => onToggle('bookTypes', value)}
              label={short}
              count={counts.bookTypes[value] ?? 0}
            />
          ))}
        </Group>
      )}
    </aside>
  );
};

const GroupTitle = ({ title, selected, onClear }: { title: string; selected: number; onClear: () => void }) => (
  <div className="mb-2 flex items-baseline justify-between gap-2">
    <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{title}</h2>
    {selected > 0 && (
      <button type="button" onClick={onClear} className="text-xs text-primary hover:underline">
        {t('Effacer')}
      </button>
    )}
  </div>
);

const Group = ({
  title,
  selected,
  onClear,
  children,
}: {
  title: string;
  selected: number;
  onClear: () => void;
  children: ReactNode;
}) => (
  <div>
    <GroupTitle title={title} selected={selected} onClear={onClear} />
    <ul className="space-y-0.5">{children}</ul>
  </div>
);

const Row = ({
  checked,
  onChange,
  label,
  count,
  leading,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  count: number;
  leading?: ReactNode;
}) => (
  <li>
    <label
      className={cn(
        'flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted',
        checked && 'font-semibold',
      )}
    >
      <Checkbox checked={checked} onCheckedChange={onChange} className="h-4 w-4 shrink-0" />
      {leading}
      <span className="flex-1 truncate">{label}</span>
      <span className="font-numeric text-xs text-muted-foreground">{count}</span>
    </label>
  </li>
);
