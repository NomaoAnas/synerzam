import { ReactNode, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BirthDateSelectProps {
  /** Format AAAA-MM-JJ */
  value: string;
  onChange: (date: string) => void;
  /** Identifiant du premier menu, pour qu'un libellé extérieur s'y rattache. */
  id?: string;
  invalid?: boolean;
}

const MONTHS = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

/**
 * De 8 à 100 ans. La version précédente commençait à 18 ans : les collégiens
 * et lycéens, public du site, ne pouvaient pas saisir leur vraie date.
 */
const YEARS = (() => {
  const now = new Date().getFullYear();
  return Array.from({ length: 93 }, (_, index) => now - 8 - index);
})();

/** Nombre de jours d'un mois ; sans année, février compte 29 jours. */
const daysIn = (month: string, year: string) =>
  month ? new Date(Number(year) || 2000, Number(month), 0).getDate() : 31;

const parse = (value: string) => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? { year: match[1], month: match[2], day: String(Number(match[3])) } : { year: '', month: '', day: '' };
};

/** Date de naissance en trois menus : jour, mois, année. */
export const BirthDateSelect = ({ value, onChange, id, invalid }: BirthDateSelectProps) => {
  const [parts, setParts] = useState(() => parse(value));
  const maxDays = daysIn(parts.month, parts.year);

  const update = (patch: Partial<typeof parts>) => {
    const next = { ...parts, ...patch };
    // Un 31 devient 30 (ou 28) si l'on change pour un mois plus court
    const max = daysIn(next.month, next.year);
    if (next.day && Number(next.day) > max) next.day = String(max);
    setParts(next);
    if (next.day && next.month && next.year) {
      onChange(`${next.year}-${next.month}-${next.day.padStart(2, '0')}`);
    }
  };

  const selectClass = cn(
    'h-11 w-full cursor-pointer appearance-none rounded-md border bg-background pl-3 pr-8 text-sm text-foreground outline-none transition-colors focus:border-primary',
    invalid ? 'border-destructive' : 'border-input',
  );

  return (
    <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
      <SelectBox>
        <select id={id} aria-label="Jour" value={parts.day} onChange={(event) => update({ day: event.target.value })} className={selectClass}>
          <option value="">Jour</option>
          {Array.from({ length: maxDays }, (_, index) => index + 1).map((day) => (
            <option key={day} value={day}>
              {day}
            </option>
          ))}
        </select>
      </SelectBox>

      <SelectBox>
        <select aria-label="Mois" value={parts.month} onChange={(event) => update({ month: event.target.value })} className={selectClass}>
          <option value="">Mois</option>
          {MONTHS.map((label, index) => (
            <option key={label} value={String(index + 1).padStart(2, '0')}>
              {label}
            </option>
          ))}
        </select>
      </SelectBox>

      <SelectBox>
        <select aria-label="Année" value={parts.year} onChange={(event) => update({ year: event.target.value })} className={selectClass}>
          <option value="">Année</option>
          {YEARS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </SelectBox>
    </div>
  );
};

const SelectBox = ({ children }: { children: ReactNode }) => (
  <div className="relative">
    {children}
    <ChevronDown
      className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      aria-hidden
    />
  </div>
);
