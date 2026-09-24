/** Décompte des sujets par type d'épreuve et par année, pour la page Explorer. */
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

/**
 * « Cours de mathématiques », « Sujets d'anglais » : l'élision devant une
 * voyelle ou un h muet, pour que les titres générés se lisent naturellement.
 */
export const withDe = (label: string): string => {
  const lower = label.toLowerCase();
  return /^[aeiouyhàâäéèêëîïôöùûü]/.test(lower) ? `d'${lower}` : `de ${lower}`;
};
