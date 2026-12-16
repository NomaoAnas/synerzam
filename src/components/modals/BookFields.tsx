import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BOOK_TYPES, SHARING_RIGHTS_HELP, SHARING_RIGHTS_LABEL, bookYears } from '@/lib/books';
import type { BookInfo, BookType } from '@/types';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
/** Fiche d'un ouvrage en cours de saisie : tout en texte, comme les champs. */
export interface BookDraft {
  type: BookType | '';
  author: string;
  publisher: string;
  year: string;
}

export const EMPTY_BOOK: BookDraft = { type: '', author: '', publisher: '', year: '' };

export const bookDraftFrom = (book?: BookInfo): BookDraft =>
  book
    ? { type: book.type, author: book.author ?? '', publisher: book.publisher ?? '', year: book.year ? String(book.year) : '' }
    : EMPTY_BOOK;

/** Fiche prête pour Firestore : les champs laissés vides n'y figurent pas. */
export const bookFromDraft = (draft: BookDraft): BookInfo => ({
  type: draft.type || 'autre',
  ...(draft.author.trim() ? { author: draft.author.trim() } : {}),
  ...(draft.publisher.trim() ? { publisher: draft.publisher.trim() } : {}),
  ...(draft.year ? { year: Number(draft.year) } : {}),
});

interface BookFieldsProps {
  value: BookDraft;
  onChange: (next: BookDraft) => void;
  /** Préfixe des identifiants, pour deux formulaires sur une même page. */
  idPrefix?: string;
}

/** Type, auteur, éditeur et année d'un ouvrage. */
export const BookFields = ({ value, onChange, idPrefix = 'book' }: BookFieldsProps) => {
  const set = <K extends keyof BookDraft>(key: K, next: BookDraft[K]) => onChange({ ...value, [key]: next });

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{t('Type d\'ouvrage *')}</Label>
        <div role="radiogroup" aria-label={t('Type d\'ouvrage')} className="grid gap-2 sm:grid-cols-2">
          {BOOK_TYPES.map((type) => (
            <label
              key={type.value}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
                value.type === type.value ? 'border-primary bg-accent' : 'border-border hover:bg-surface',
              )}
            >
              <input
                type="radio"
                name={`${idPrefix}-type`}
                value={type.value}
                checked={value.type === type.value}
                onChange={() => set('type', type.value)}
                className="mt-1 accent-primary"
              />
              <span>
                <span className="block text-sm font-medium">{type.label}</span>
                <span className="block text-xs text-muted-foreground">{type.description}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-author`}>{t('Auteur (optionnel)')}</Label>
          <Input
            id={`${idPrefix}-author`}
            value={value.author}
            onChange={(event) => set('author', event.target.value)}
            placeholder={t('Ex : Victor Hugo')}
            maxLength={120}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-publisher`}>{t('Éditeur ou établissement (optionnel)')}</Label>
          <Input
            id={`${idPrefix}-publisher`}
            value={value.publisher}
            onChange={(event) => set('publisher', event.target.value)}
            placeholder={t('Ex : Larousse, Université Abdou Moumouni')}
            maxLength={120}
          />
        </div>
      </div>

      <div className="space-y-2 sm:max-w-[12rem]">
        <Label htmlFor={`${idPrefix}-year`}>{t('Année (optionnel)')}</Label>
        <Select value={value.year || 'none'} onValueChange={(next) => set('year', next === 'none' ? '' : next)}>
          <SelectTrigger id={`${idPrefix}-year`}>
            <SelectValue placeholder={t('Année')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">{t('Non précisée')}</SelectItem>
            {bookYears().map((year) => (
              <SelectItem key={year} value={String(year)}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

interface SharingRightsCheckProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

/** « J'ai le droit de partager cet ouvrage » : obligatoire pour le diffuser. */
export const SharingRightsCheck = ({ checked, onChange, id = 'sharing-rights' }: SharingRightsCheckProps) => (
  <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3">
    <Checkbox id={id} checked={checked} onCheckedChange={(next) => onChange(next === true)} className="mt-0.5" />
    <Label htmlFor={id} className="cursor-pointer font-normal">
      <span className="block text-sm font-medium">{t(SHARING_RIGHTS_LABEL)}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">{t(SHARING_RIGHTS_HELP)}</span>
    </Label>
  </div>
);
