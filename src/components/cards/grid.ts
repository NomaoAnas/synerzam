/**
 * Grilles de vignettes.
 * `wide` : pleine largeur (accueil, recherche, profil).
 * `sidebar` : à côté d'une colonne de filtres.
 */
export const DOCUMENT_GRID = {
  wide: 'grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6',
  sidebar: 'grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4',
} as const;

export type GridDensity = keyof typeof DOCUMENT_GRID;
