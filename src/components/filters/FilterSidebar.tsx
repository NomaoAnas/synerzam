import { ReactNode, useEffect, useState } from 'react';
import { GraduationCap, Library, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { DISCIPLINES, FILE_TYPES } from '@/lib/content';
import { EXAM_TYPES } from '@/lib/exams';
import { BOOK_TYPES } from '@/lib/books';
import type { FilterState } from '@/hooks/useContentFilters';
import type { ExamFacets, Facets } from '@/lib/facets';
import { cn } from '@/lib/utils';

interface FilterSidebarProps {
  filters: FilterState;
  onChange: (key: keyof FilterState, value: string) => void;
  onReset: () => void;
  activeCount: number;
  facets: Facets;
  /** Listes de sujets d'examen : filtres par épreuve et par année. */
  examFacets?: ExamFacets;
  /** Listes d'ouvrages : filtre par type (livre, dictionnaire…). */
  bookFacets?: Record<string, number>;
  className?: string;
}

/**
 * Colonne de filtres des listes, à la manière des catalogues documentaires :
 * chaque valeur affiche le nombre de documents qu'elle contient, et seules les
 * valeurs représentées sont proposées — pas de filtre qui mène à une page vide.
 */
export const FilterSidebar = ({
  filters,
  onChange,
  onReset,
  activeCount,
  facets,
  examFacets,
  bookFacets,
  className,
}: FilterSidebarProps) => {
  const [term, setTerm] = useState(filters.search);

  // Filtrage différé : filtrer à chaque frappe ferait sautiller la grille.
  useEffect(() => setTerm(filters.search), [filters.search]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (term !== filters.search) onChange('search', term);
    }, 250);
    return () => clearTimeout(timer);
  }, [term]); // eslint-disable-line react-hooks/exhaustive-deps

  const disciplines = DISCIPLINES.filter(
    (d) => facets.disciplines[d.value] || filters.discipline === d.value,
  );
  const formats = FILE_TYPES.filter((f) => facets.formats[f.value] || filters.fileType === f.value);
  const examTypes = examFacets
    ? EXAM_TYPES.filter((t) => examFacets.types[t.value] || filters.examType === t.value)
    : [];
  const years = examFacets
    ? Object.keys(examFacets.years).sort((a, b) => Number(b) - Number(a))
    : [];
  const bookTypes = bookFacets
    ? BOOK_TYPES.filter((t) => bookFacets[t.value] || filters.bookType === t.value)
    : [];

  return (
    <aside className={cn('space-y-7', className)} aria-label="Filtres">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Filtrer cette liste…"
          aria-label="Filtrer cette liste"
          className="h-9 bg-surface pl-9"
        />
      </div>

      {examTypes.length > 0 && (
        <FacetGroup title="Épreuve">
          <FacetButton
            active={filters.examType === 'all'}
            onClick={() => onChange('examType', 'all')}
            label="Toutes les épreuves"
            count={facets.total}
          />
          {examTypes.map(({ value, label }) => (
            <FacetButton
              key={value}
              active={filters.examType === value}
              onClick={() => onChange('examType', value)}
              label={label}
              count={examFacets?.types[value] ?? 0}
              leading={<GraduationCap className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />}
            />
          ))}
        </FacetGroup>
      )}

      {years.length > 0 && (
        <div>
          <h2 className="mb-2 font-sans text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Année
          </h2>
          <ul className="flex flex-wrap gap-1.5">
            {years.map((year) => {
              const active = filters.year === year;
              return (
                <li key={year}>
                  <button
                    type="button"
                    onClick={() => onChange('year', active ? 'all' : year)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs font-medium font-numeric transition-colors',
                      active
                        ? 'border-transparent bg-foreground text-background'
                        : 'border-border text-foreground/85 hover:bg-muted',
                    )}
                  >
                    {year}
                    <span className={cn(active ? 'text-background/70' : 'text-muted-foreground')}>
                      {examFacets?.years[year]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {bookTypes.length > 0 && (
        <FacetGroup title="Type d'ouvrage">
          <FacetButton
            active={filters.bookType === 'all'}
            onClick={() => onChange('bookType', 'all')}
            label="Tous les ouvrages"
            count={facets.total}
          />
          {bookTypes.map(({ value, label }) => (
            <FacetButton
              key={value}
              active={filters.bookType === value}
              onClick={() => onChange('bookType', value)}
              label={label}
              count={bookFacets?.[value] ?? 0}
              leading={<Library className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />}
            />
          ))}
        </FacetGroup>
      )}

      <FacetGroup title="Matière">
        <FacetButton
          active={filters.discipline === 'all'}
          onClick={() => onChange('discipline', 'all')}
          label="Toutes les matières"
          count={facets.total}
        />
        {disciplines.map(({ value, label, solid }) => (
          <FacetButton
            key={value}
            active={filters.discipline === value}
            onClick={() => onChange('discipline', value)}
            label={label}
            count={facets.disciplines[value] ?? 0}
            leading={<span className={cn('h-2 w-2 shrink-0 rounded-full', solid)} aria-hidden />}
          />
        ))}
      </FacetGroup>

      {formats.length > 0 && (
        <FacetGroup title="Format">
          <FacetButton
            active={filters.fileType === 'all'}
            onClick={() => onChange('fileType', 'all')}
            label="Tous les formats"
            count={facets.total}
          />
          {formats.map(({ value, label, icon: Icon }) => (
            <FacetButton
              key={value}
              active={filters.fileType === value}
              onClick={() => onChange('fileType', value)}
              label={label}
              count={facets.formats[value] ?? 0}
              leading={<Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />}
            />
          ))}
        </FacetGroup>
      )}

      {activeCount > 0 && (
        <button type="button" onClick={onReset} className="text-sm font-semibold text-primary hover:underline">
          Effacer les filtres
        </button>
      )}
    </aside>
  );
};

const FacetGroup = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <h2 className="mb-2 font-sans text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{title}</h2>
    <ul className="space-y-0.5">{children}</ul>
  </div>
);

const FacetButton = ({
  active,
  onClick,
  label,
  count,
  leading,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  leading?: ReactNode;
}) => (
  <li>
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors',
        active ? 'bg-accent font-semibold text-accent-foreground' : 'text-foreground/85 hover:bg-muted',
      )}
    >
      {leading}
      <span className="flex-1 truncate">{label}</span>
      <span className="font-numeric text-xs text-muted-foreground">{count}</span>
    </button>
  </li>
);
