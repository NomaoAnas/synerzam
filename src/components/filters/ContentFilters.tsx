import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DISCIPLINES, FILE_TYPES, getDiscipline, getFileType } from '@/lib/content';
import { EXAM_TYPES, getExamType } from '@/lib/exams';
import { BOOK_TYPES, getBookType } from '@/lib/books';
import { SORT_OPTIONS, type FilterState } from '@/hooks/useContentFilters';

interface ContentFiltersProps {
  filters: FilterState;
  onChange: (key: keyof FilterState, value: string) => void;
  onReset: () => void;
  activeCount: number;
  /** Nombre de documents après filtrage, affiché à droite. */
  resultCount: number;
  /** Ajoute le filtre par type d'épreuve (listes de sujets d'examen). */
  showExamType?: boolean;
  /** Ajoute le filtre par type d'ouvrage (liste des ouvrages). */
  showBookType?: boolean;
}

/** Barre de filtres d'une liste sur petit écran : recherche, matière, format, tri. */
export const ContentFilters = ({
  filters,
  onChange,
  onReset,
  activeCount,
  resultCount,
  showExamType = false,
  showBookType = false,
}: ContentFiltersProps) => {
  const [term, setTerm] = useState(filters.search);

  // Recherche différée : filtrer à chaque frappe ferait sautiller la grille.
  useEffect(() => setTerm(filters.search), [filters.search]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (term !== filters.search) onChange('search', term);
    }, 250);
    return () => clearTimeout(timer);
  }, [term]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="border-y border-border py-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:max-w-sm lg:flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Titre, auteur, mot-clé…"
            aria-label="Filtrer les documents"
            className="bg-surface pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" aria-hidden />

          {showExamType && (
            <Select value={filters.examType} onValueChange={(value) => onChange('examType', value)}>
              <SelectTrigger className="w-[170px] bg-surface" aria-label="Filtrer par épreuve">
                <SelectValue placeholder="Épreuve" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les épreuves</SelectItem>
                {EXAM_TYPES.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {showBookType && (
            <Select value={filters.bookType} onValueChange={(value) => onChange('bookType', value)}>
              <SelectTrigger className="w-[170px] bg-surface" aria-label="Filtrer par type d'ouvrage">
                <SelectValue placeholder="Type d'ouvrage" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les ouvrages</SelectItem>
                {BOOK_TYPES.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={filters.discipline} onValueChange={(value) => onChange('discipline', value)}>
            <SelectTrigger className="w-[170px] bg-surface" aria-label="Filtrer par discipline">
              <SelectValue placeholder="Discipline" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes disciplines</SelectItem>
              {DISCIPLINES.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.fileType} onValueChange={(value) => onChange('fileType', value)}>
            <SelectTrigger className="w-[140px] bg-surface" aria-label="Filtrer par format">
              <SelectValue placeholder="Format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous formats</SelectItem>
              {FILE_TYPES.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.sort} onValueChange={(value) => onChange('sort', value)}>
            <SelectTrigger className="w-[165px] bg-surface" aria-label="Trier les documents">
              <SelectValue placeholder="Trier" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <p className="text-sm text-muted-foreground lg:ml-auto" aria-live="polite">
          <span className="font-numeric font-medium text-foreground">{resultCount}</span>{' '}
          {resultCount > 1 ? 'documents' : 'document'}
        </p>
      </div>

      {/* Rappel des filtres actifs, chacun retirable */}
      {activeCount > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {filters.search && (
            <FilterChip label={`« ${filters.search} »`} onRemove={() => onChange('search', '')} />
          )}
          {filters.examType !== 'all' && (
            <FilterChip label={getExamType(filters.examType).label} onRemove={() => onChange('examType', 'all')} />
          )}
          {filters.year !== 'all' && <FilterChip label={filters.year} onRemove={() => onChange('year', 'all')} />}
          {filters.bookType !== 'all' && (
            <FilterChip label={getBookType(filters.bookType).label} onRemove={() => onChange('bookType', 'all')} />
          )}
          {filters.discipline !== 'all' && (
            <FilterChip
              label={getDiscipline(filters.discipline).label}
              onRemove={() => onChange('discipline', 'all')}
            />
          )}
          {filters.fileType !== 'all' && (
            <FilterChip label={getFileType(filters.fileType).label} onRemove={() => onChange('fileType', 'all')} />
          )}
          <Button variant="ghost" size="sm" onClick={onReset} className="h-7 px-2 text-xs text-muted-foreground">
            Tout effacer
          </Button>
        </div>
      )}
    </div>
  );
};

const FilterChip = ({ label, onRemove }: { label: string; onRemove: () => void }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface py-1 pl-3 pr-1.5 text-xs font-medium">
    {label}
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Retirer le filtre ${label}`}
      className="grid h-4 w-4 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
    >
      <X className="h-3 w-3" aria-hidden />
    </button>
  </span>
);
