import { ReactNode, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { DISCIPLINES, FILE_TYPES } from '@/lib/content';
import type { FilterState } from '@/hooks/useContentFilters';
import type { Facets } from '@/lib/facets';
import { cn } from '@/lib/utils';

interface FilterSidebarProps {
  filters: FilterState;
  onChange: (key: keyof FilterState, value: string) => void;
  onReset: () => void;
  activeCount: number;
  facets: Facets;
  className?: string;
}

/**
 * Colonne de filtres des listes, à la manière des catalogues documentaires :
 * chaque valeur affiche le nombre de documents qu'elle contient, et seules les
 * valeurs représentées sont proposées — pas de filtre qui mène à une page vide.
 */
export const FilterSidebar = ({ filters, onChange, onReset, activeCount, facets, className }: FilterSidebarProps) => {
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
