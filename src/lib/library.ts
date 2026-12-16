import { BookOpen, FileEdit, GraduationCap, Library, type LucideIcon } from 'lucide-react';
import { coursePath, getBookType, isBook } from '@/lib/books';
import { exercisePath, getExamType, isExam } from '@/lib/exams';
import { getDiscipline, getFileType } from '@/lib/content';
import type { Course, Exercise } from '@/types';

import { getLang, t } from '@/i18n';
/**
 * La bibliothèque : une seule liste pour les quatre familles de documents,
 * que l'on restreint en cochant des matières, des formats, des épreuves.
 *
 * Les documents vivent dans deux collections — cours et ouvrages ensemble,
 * exercices et sujets ensemble — d'où cette entrée commune, qui porte la
 * famille à côté du document.
 */
export type DocumentKind = 'course' | 'exercise' | 'exam' | 'book';

export interface KindMeta {
  value: DocumentKind;
  label: string;
  /** Pluriel, pour les titres : « Sujets de physique ». */
  plural: string;
  icon: LucideIcon;
}

export const KINDS: KindMeta[] = [
  { value: 'course', get label() { return t('Cours@un'); }, get plural() { return t('Cours'); }, icon: BookOpen },
  { value: 'exercise', get label() { return t('Exercice'); }, get plural() { return t('Exercices'); }, icon: FileEdit },
  { value: 'exam', get label() { return t('Sujet'); }, get plural() { return t('Sujets'); }, icon: GraduationCap },
  { value: 'book', get label() { return t('Ouvrage'); }, get plural() { return t('Ouvrages'); }, icon: Library },
];

export const getKind = (value?: string | null): KindMeta => KINDS.find((kind) => kind.value === value) ?? KINDS[0];

export type LibraryEntry =
  | { id: string; kind: 'course' | 'book'; doc: Course }
  | { id: string; kind: 'exercise' | 'exam'; doc: Exercise };

/** Un cours, ou un ouvrage si le document le dit. */
export const courseEntry = (doc: Course): LibraryEntry => ({ id: doc.id, kind: isBook(doc) ? 'book' : 'course', doc });

/** Un exercice, ou un sujet d'examen. */
export const exerciseEntry = (doc: Exercise): LibraryEntry => ({
  id: doc.id,
  kind: isExam(doc) ? 'exam' : 'exercise',
  doc,
});

/** Les fiches gardent leurs adresses : « /courses/id », « /exams/id »… */
export const entryPath = (entry: LibraryEntry): string =>
  entry.kind === 'course' || entry.kind === 'book' ? coursePath(entry.doc) : exercisePath(entry.doc);

const entryDate = (entry: LibraryEntry): number =>
  new Date(entry.doc.publishedAt || entry.doc.createdAt || 0).getTime();

/* ------------------------------------------------------------------
   Filtres
   ------------------------------------------------------------------ */

/** Chaque filtre retient une liste de valeurs cochées. */
export type FilterKey = 'kinds' | 'disciplines' | 'formats' | 'examTypes' | 'years' | 'bookTypes';

export const FILTER_KEYS: FilterKey[] = ['kinds', 'disciplines', 'formats', 'examTypes', 'years', 'bookTypes'];

export type SortOption = 'recent' | 'popular' | 'downloaded' | 'title';

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'recent', get label() { return t('Plus récents'); } },
  { value: 'popular', get label() { return t('Plus consultés'); } },
  { value: 'downloaded', get label() { return t('Plus téléchargés'); } },
  { value: 'title', get label() { return t('Ordre alphabétique'); } },
];

export type FilterState = Record<FilterKey, string[]> & {
  search: string;
  sort: SortOption;
};

/** Nom de chaque filtre dans l'adresse — en français, puisqu'elle se partage. */
export const LIBRARY_PARAMS: Record<FilterKey | 'search' | 'sort', string> = {
  search: 'q',
  kinds: 'type',
  disciplines: 'matiere',
  formats: 'format',
  examTypes: 'epreuve',
  years: 'annee',
  bookTypes: 'ouvrage',
  sort: 'tri',
};

export const LIBRARY_PATH = '/bibliotheque';

/**
 * Adresse d'une liste déjà filtrée : « /bibliotheque?type=exam&matiere=physique ».
 * Les liens du site y arrivent donc cases cochées.
 */
export const libraryPath = (query: Partial<Record<FilterKey | 'search', string | string[]>> = {}): string => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    const text = Array.isArray(value) ? value.join(',') : value;
    if (text) params.set(LIBRARY_PARAMS[key as FilterKey | 'search'], text);
  }
  const search = params.toString();
  return search ? `${LIBRARY_PATH}?${search}` : LIBRARY_PATH;
};

/** Libellé d'une valeur cochée, pour les étiquettes de rappel. */
export const filterLabel = (key: FilterKey, value: string): string => {
  switch (key) {
    case 'kinds':
      return getKind(value).plural;
    case 'disciplines':
      return getDiscipline(value).label;
    case 'formats':
      return getFileType(value).label;
    case 'examTypes':
      return getExamType(value).label;
    case 'bookTypes':
      return getBookType(value).short;
    case 'years':
      return value;
  }
};

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    // Retire les accents que NFD a détachés : « évaluation » se trouve avec « evaluation »
    .replace(/\p{M}/gu, '');

/** Ce que la recherche parcourt : titre, description, déposant, auteur de l'ouvrage. */
const haystack = (entry: LibraryEntry): string => {
  const doc = entry.doc;
  const book = 'book' in doc ? doc.book : undefined;
  return normalize(
    [doc.title, doc.description ?? '', doc.teacherName ?? '', book?.author ?? '', book?.publisher ?? ''].join(' '),
  );
};

/** Valeur d'une entrée pour un filtre donné ; `null` quand elle n'en a pas. */
const valueFor = (entry: LibraryEntry, key: FilterKey): string | null => {
  switch (key) {
    case 'kinds':
      return entry.kind;
    case 'disciplines':
      return entry.doc.discipline ?? null;
    case 'formats':
      return entry.doc.typeFile ?? null;
    case 'examTypes':
      return entry.kind === 'exam' ? entry.doc.exam?.type ?? null : null;
    case 'years':
      return entry.kind === 'exam' && entry.doc.exam?.year ? String(entry.doc.exam.year) : null;
    case 'bookTypes':
      return entry.kind === 'book' ? entry.doc.book?.type ?? 'autre' : null;
  }
};

/**
 * Vrai si l'entrée passe tous les filtres, `except` mis de côté.
 *
 * Plusieurs cases cochées dans un même filtre élargissent la liste
 * (mathématiques *ou* physique) ; deux filtres différents la restreignent
 * (physique *et* PDF).
 */
export const matches = (entry: LibraryEntry, filters: FilterState, except?: FilterKey): boolean => {
  const term = normalize(filters.search.trim());
  if (term && !haystack(entry).includes(term)) return false;
  return FILTER_KEYS.every((key) => {
    if (key === except || filters[key].length === 0) return true;
    const value = valueFor(entry, key);
    return value !== null && filters[key].includes(value);
  });
};

export interface EntryStats {
  viewsCount: number;
  downloadCount: number;
}

export type EntryStatsMap = Record<string, EntryStats | undefined>;

export const sortEntries = (entries: LibraryEntry[], sort: SortOption, stats: EntryStatsMap): LibraryEntry[] =>
  [...entries].sort((a, b) => {
    switch (sort) {
      case 'popular':
        return (stats[b.id]?.viewsCount ?? 0) - (stats[a.id]?.viewsCount ?? 0) || entryDate(b) - entryDate(a);
      case 'downloaded':
        return (stats[b.id]?.downloadCount ?? 0) - (stats[a.id]?.downloadCount ?? 0) || entryDate(b) - entryDate(a);
      case 'title':
        return a.doc.title.localeCompare(b.doc.title, getLang());
      default:
        return entryDate(b) - entryDate(a);
    }
  });

/**
 * Nombre de documents derrière chaque case d'un filtre.
 *
 * Le décompte tient compte des autres filtres, mais pas de celui que l'on
 * compte : cocher une deuxième matière montre bien ce qu'elle ajoute.
 */
export const countFor = (entries: LibraryEntry[], filters: FilterState, key: FilterKey): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const entry of entries) {
    if (!matches(entry, filters, key)) continue;
    const value = valueFor(entry, key);
    if (value !== null) counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
};
