import type { BookInfo, BookType } from '@/types';

import { t } from '@/i18n';
/**
 * Ouvrages : livres, manuels, dictionnaires, œuvres, mémoires, modèles…
 *
 * Un ouvrage est rangé avec les cours (une collection, un fichier, pas de
 * correction), distingué par `docType: 'book'` et complété par sa fiche.
 * L'application mobile lit et écrit la même forme.
 */

export interface BookTypeMeta {
  value: BookType;
  label: string;
  /** Forme courte, pour les badges : « Dictionnaire ». */
  short: string;
  description: string;
}

export const BOOK_TYPES: BookTypeMeta[] = [
  { value: 'livre', get label() { return t('Livre ou manuel'); }, get short() { return t('Livre'); }, get description() { return t('Manuels scolaires, livres de cours, ouvrages de référence'); } },
  { value: 'dictionnaire', get label() { return t('Dictionnaire'); }, get short() { return t('Dictionnaire'); }, get description() { return t('Dictionnaires, lexiques, encyclopédies'); } },
  { value: 'oeuvre', get label() { return t('Roman ou œuvre'); }, get short() { return t('Œuvre'); }, get description() { return t('Romans, œuvres au programme, poésie, théâtre'); } },
  { value: 'memoire', get label() { return t('Mémoire ou rapport'); }, get short() { return t('Mémoire'); }, get description() { return t('Mémoires, thèses, rapports de stage, exposés'); } },
  { value: 'modele', get label() { return t('Modèle'); }, get short() { return t('Modèle'); }, get description() { return t('Lettres types, plans et structures exemplaires'); } },
  { value: 'autre', get label() { return t('Autre'); }, get short() { return t('Ouvrage'); }, get description() { return t('Tout autre document utile'); } },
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
 * Un ouvrage est souvent protégé par le droit d'auteur : pour le déposer,
 * public ou sur code, il faut déclarer en avoir le droit.
 */
export const needsSharingRights = (docType: string | undefined): boolean => docType === 'book';

export const SHARING_RIGHTS_LABEL = "J'ai le droit de partager cet ouvrage";
export const SHARING_RIGHTS_HELP =
  "Domaine public, licence libre, ou votre propre travail. N'y déposez pas un ouvrage protégé par le droit d'auteur.";

/** Années proposées : de l'année en cours à cent ans en arrière. */
export const bookYears = (): number[] => {
  const now = new Date().getFullYear();
  return Array.from({ length: 101 }, (_, index) => now - index);
};
