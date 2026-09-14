import type { BookInfo, BookType } from '@/types';

/**
 * Ouvrages : livres, manuels, dictionnaires, œuvres, mémoires, modèles…
 *
 * Un ouvrage est rangé avec les cours (une collection, un fichier, pas de
 * correction), distingué par `docType: 'book'` et complété par sa fiche. Les
 * règles Firestore des cours s'appliquent telles quelles, bibliothèque
 * personnelle comprise. L'application mobile lit et écrit la même forme.
 */

export interface BookTypeMeta {
  value: BookType;
  label: string;
  /** Forme courte, pour les badges : « Dictionnaire ». */
  short: string;
  description: string;
}

export const BOOK_TYPES: BookTypeMeta[] = [
  { value: 'livre', label: 'Livre ou manuel', short: 'Livre', description: 'Manuels scolaires, livres de cours, ouvrages de référence' },
  { value: 'dictionnaire', label: 'Dictionnaire', short: 'Dictionnaire', description: 'Dictionnaires, lexiques, encyclopédies' },
  { value: 'oeuvre', label: 'Roman ou œuvre', short: 'Œuvre', description: 'Romans, œuvres au programme, poésie, théâtre' },
  { value: 'memoire', label: 'Mémoire ou rapport', short: 'Mémoire', description: 'Mémoires, thèses, rapports de stage, exposés' },
  { value: 'modele', label: 'Modèle', short: 'Modèle', description: 'Lettres types, plans et structures exemplaires' },
  { value: 'autre', label: 'Autre', short: 'Ouvrage', description: 'Tout autre document utile' },
];

export const getBookType = (value?: string | null): BookTypeMeta =>
  BOOK_TYPES.find((type) => type.value === value) ?? BOOK_TYPES[BOOK_TYPES.length - 1];

export const isBook = (doc?: { docType?: string } | null): boolean => doc?.docType === 'book';

/** « Dictionnaire · Larousse · 2019 ». */
export const bookLabel = (book?: BookInfo | null): string =>
  book ? [getBookType(book.type).short, book.publisher, book.year].filter(Boolean).join(' · ') : 'Ouvrage';

/** Chemin de la fiche d'un document de la collection des cours : cours ou ouvrage. */
export const coursePath = (doc: { id: string; docType?: string }): string =>
  `${isBook(doc) ? '/ouvrages' : '/courses'}/${doc.id}`;

/**
 * Un ouvrage est souvent protégé par le droit d'auteur : pour le diffuser,
 * public ou sur code, il faut déclarer en avoir le droit. Dans la
 * bibliothèque personnelle, non.
 */
export const needsSharingRights = (docType: string | undefined, visibility: string): boolean =>
  docType === 'book' && visibility !== 'personal';

export const SHARING_RIGHTS_LABEL = "J'ai le droit de partager cet ouvrage";
export const SHARING_RIGHTS_HELP =
  "Domaine public, licence libre, ou votre propre travail. Un ouvrage protégé par le droit d'auteur se garde dans votre bibliothèque personnelle.";

/** Années proposées : de l'année en cours à cent ans en arrière. */
export const bookYears = (): number[] => {
  const now = new Date().getFullYear();
  return Array.from({ length: 101 }, (_, index) => now - index);
};
