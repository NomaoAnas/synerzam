/**
 * Couleurs d'accent proposées au visiteur.
 *
 * Chaque teinte est déclinée pour les deux thèmes : en clair l'accent porte du
 * texte blanc, en sombre du texte encre. Les valeurs sont choisies pour que les
 * deux cas franchissent le seuil de contraste AA — un accent laissé au libre
 * choix ne doit pas pouvoir rendre un bouton illisible.
 *
 * Le premier de la liste est l'accent par défaut ; ses valeurs doivent rester
 * identiques à celles de `--primary` dans index.css.
 */

export interface Accent {
  id: string;
  label: string;
  /** Teinte, saturation et luminosité du jeton `--primary`, par thème. */
  light: string;
  dark: string;
}

export const ACCENTS: Accent[] = [
  { id: 'ocean', label: 'Océan', light: '192 74% 27%', dark: '188 64% 52%' },
  { id: 'encre', label: 'Encre', light: '220 62% 40%', dark: '216 80% 68%' },
  { id: 'foret', label: 'Forêt', light: '158 58% 26%', dark: '158 52% 50%' },
  { id: 'terracotta', label: 'Terracotta', light: '16 60% 42%', dark: '18 68% 55%' },
  { id: 'prune', label: 'Prune', light: '300 38% 36%', dark: '300 46% 68%' },
  { id: 'bordeaux', label: 'Bordeaux', light: '348 62% 38%', dark: '348 68% 64%' },
  { id: 'ocre', label: 'Ocre', light: '36 78% 31%', dark: '40 80% 56%' },
  { id: 'ardoise', label: 'Ardoise', light: '210 24% 32%', dark: '210 28% 64%' },
];

export const DEFAULT_ACCENT = ACCENTS[0].id;

export const getAccent = (id?: string | null): Accent =>
  ACCENTS.find((accent) => accent.id === id) ?? ACCENTS[0];

/**
 * Clé lue par le script placé en tête de `index.html`. Elle contient les
 * variables déjà résolues pour les deux thèmes : le script peut les poser
 * avant le premier rendu sans connaître la table ci-dessus.
 */
export const ACCENT_VARS_KEY = 'rabanet-accent-vars';

type TokenMap = Record<string, string>;

/** Jetons pilotés par l'accent, tous dérivés de la même teinte. */
const tokensFor = (value: string, isDark: boolean): TokenMap => {
  const [hue, saturation] = value.split(' ');
  // Le texte d'accent se pose sur des aplats très clairs (ou très sombres) :
  // on le fonce en clair, on l'éclaircit en sombre.
  const readable = `${hue} ${saturation} ${isDark ? '72%' : '32%'}`;
  return {
    '--primary': value,
    '--ring': value,
    '--sidebar-primary': value,
    '--sidebar-ring': value,
    '--accent-foreground': readable,
    '--sidebar-accent-foreground': readable,
  };
};

/**
 * Applique l'accent sur l'élément racine.
 *
 * Les variables sont écrites en ligne : elles priment sur `:root` comme sur
 * `.dark` sans jouer sur la spécificité des sélecteurs.
 */
export const applyAccent = (id: string, isDark: boolean): void => {
  const accent = getAccent(id);
  const root = document.documentElement;

  for (const [token, value] of Object.entries(tokensFor(isDark ? accent.dark : accent.light, isDark))) {
    root.style.setProperty(token, value);
  }

  try {
    localStorage.setItem(
      ACCENT_VARS_KEY,
      JSON.stringify({ light: tokensFor(accent.light, false), dark: tokensFor(accent.dark, true) }),
    );
  } catch {
    // Stockage indisponible (navigation privée stricte) : l'accent s'applique
    // quand même, il sera simplement recalculé au prochain chargement.
  }
};
