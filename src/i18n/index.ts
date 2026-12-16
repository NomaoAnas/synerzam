import { useSyncExternalStore } from 'react';
import { en } from './en';

/**
 * Traduction du site, en français (langue d'origine) et en anglais.
 *
 * La phrase française sert de clé : le code reste lisible, et le français n'a
 * pas besoin de dictionnaire. `en.ts` donne l'équivalent anglais de chaque
 * phrase ; une phrase absente reste en français plutôt que de disparaître.
 *
 * Changer de langue remonte l'application (voir `App`) : chaque texte, y
 * compris les libellés des listes de `lib/`, est recalculé d'un coup.
 */
export type Lang = 'fr' | 'en';

export const LANGS: { value: Lang; label: string; short: string }[] = [
  { value: 'fr', label: 'Français', short: 'FR' },
  { value: 'en', label: 'English', short: 'EN' },
];

const STORAGE_KEY = 'synerzam-lang';

const detect = (): Lang => {
  // Les tests vérifient les messages d'origine, en français.
  if (import.meta.env.MODE === 'test') return 'fr';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    // Stockage indisponible (navigation privée stricte) : on suit le navigateur.
  }
  const preferred = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
  // Le français d'abord : c'est la langue du fonds. L'anglais pour tout autre navigateur.
  return preferred.some((tag) => tag?.toLowerCase().startsWith('fr')) || preferred.length === 0 ? 'fr' : 'en';
};

let current: Lang = detect();
const listeners = new Set<() => void>();

const applyToDocument = (lang: Lang) => {
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
};
applyToDocument(current);

export const getLang = (): Lang => current;

/** Code de langue pour `Intl` : dates et nombres suivent la langue choisie. */
export const locale = (): string => (current === 'en' ? 'en-GB' : 'fr-FR');

export const setLang = (lang: Lang) => {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Le choix vaut alors pour la visite en cours seulement.
  }
  applyToDocument(lang);
  listeners.forEach((notify) => notify());
};

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

/** Langue courante, et re-rendu quand elle change. */
export const useLang = (): Lang => useSyncExternalStore(subscribe, getLang, getLang);

const dictionary: Record<string, string> = en;
// Phrases encore sans traduction, relevées en développement pour les compléter.
const missing = new Set<string>();

/**
 * Une même phrase française peut demander deux traductions : « Cours » au
 * singulier et au pluriel. La clé porte alors un contexte après « @ »
 * (« Cours@un »), retiré à l'affichage en français.
 */
const withoutContext = (key: string) => key.replace(/@[\w-]+$/, '');

/**
 * Traduit une phrase française. Les variables s'écrivent `{{nom}}` :
 * `t('{{count}} vues', { count: 3 })`.
 */
export const t = (key: string, vars?: Record<string, string | number>): string => {
  let text = withoutContext(key);
  if (current === 'en') {
    const found = dictionary[key];
    if (found !== undefined) text = found;
    else if (import.meta.env.DEV && !missing.has(key)) {
      missing.add(key);
      (window as unknown as { __i18nMissing?: string[] }).__i18nMissing = [...missing];
    }
  }
  if (!vars) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
};

/** Accord simple : `plural(n, '{{count}} vue', '{{count}} vues')`, traduit. */
export const plural = (count: number, one: string, many: string, vars: Record<string, string | number> = {}) =>
  t(count > 1 || (current === 'en' && count === 0) ? many : one, { count, ...vars });
