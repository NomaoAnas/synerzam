/** Décompte des documents par matière et par format, pour les filtres latéraux. */
export interface Facets {
  total: number;
  disciplines: Record<string, number>;
  formats: Record<string, number>;
}

export const countFacets = (items: { discipline?: string; typeFile?: string }[]): Facets => {
  const disciplines: Record<string, number> = {};
  const formats: Record<string, number> = {};

  for (const item of items) {
    if (item.discipline) disciplines[item.discipline] = (disciplines[item.discipline] ?? 0) + 1;
    if (item.typeFile) formats[item.typeFile] = (formats[item.typeFile] ?? 0) + 1;
  }

  return { total: items.length, disciplines, formats };
};

/**
 * « Cours de mathématiques », « Cours d'anglais » : l'élision devant une
 * voyelle ou un h muet, pour que les titres générés se lisent naturellement.
 */
export const withDe = (label: string): string => {
  const lower = label.toLowerCase();
  return /^[aeiouyhàâäéèêëîïôöùûü]/.test(lower) ? `d'${lower}` : `de ${lower}`;
};
