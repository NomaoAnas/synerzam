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

/** Décompte des sujets par type d'épreuve et par année. */
export interface ExamFacets {
  types: Record<string, number>;
  years: Record<string, number>;
}

export const countExamFacets = (items: { exam?: { type?: string; year?: number } }[]): ExamFacets => {
  const types: Record<string, number> = {};
  const years: Record<string, number> = {};

  for (const { exam } of items) {
    if (exam?.type) types[exam.type] = (types[exam.type] ?? 0) + 1;
    if (exam?.year) years[String(exam.year)] = (years[String(exam.year)] ?? 0) + 1;
  }

  return { types, years };
};

/** Décompte des ouvrages par type : livre, dictionnaire, œuvre… */
export const countBookFacets = (items: { book?: { type?: string } }[]): Record<string, number> => {
  const types: Record<string, number> = {};
  for (const { book } of items) {
    const type = book?.type ?? 'autre';
    types[type] = (types[type] ?? 0) + 1;
  }
  return types;
};

/**
 * « Cours de mathématiques », « Cours d'anglais » : l'élision devant une
 * voyelle ou un h muet, pour que les titres générés se lisent naturellement.
 */
export const withDe = (label: string): string => {
  const lower = label.toLowerCase();
  return /^[aeiouyhàâäéèêëîïôöùûü]/.test(lower) ? `d'${lower}` : `de ${lower}`;
};
