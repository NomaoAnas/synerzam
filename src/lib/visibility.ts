import type { ContentVisibility } from '@/types';

/**
 * Diffusion d'un document.
 *
 * - `public` : dans les listes, pour tout le monde ;
 * - `private` : absent des listes, il s'ouvre avec un code d'accès ;
 * - `personal` : bibliothèque personnelle, visible par son auteur seul.
 *
 * Les documents personnels sont protégés par les règles Firestore : une
 * requête qui pourrait en renvoyer à quelqu'un d'autre que leur auteur est
 * refusée en bloc. Toute liste partagée doit donc préciser les visibilités
 * qu'elle lit, avec `where('visibility', 'in', SHARED_VISIBILITIES)`.
 */
export const SHARED_VISIBILITIES: ContentVisibility[] = ['public', 'private'];

export const VISIBILITY_OPTIONS: { value: ContentVisibility; label: string; description: string }[] = [
  { value: 'public', label: 'Public', description: 'Dans la bibliothèque, pour tout le monde.' },
  { value: 'private', label: 'Privé', description: 'Absent des listes : il s’ouvre avec un code d’accès que vous partagez.' },
  { value: 'personal', label: 'Personnel', description: 'Dans votre bibliothèque personnelle : vous seul pouvez le voir.' },
];

export const visibilityLabel = (value?: ContentVisibility | null): string =>
  VISIBILITY_OPTIONS.find((option) => option.value === value)?.label ?? 'Public';

/** La correction suit son exercice : personnelle avec lui, partagée sinon. */
export const correctionVisibilityFor = (exerciseVisibility?: ContentVisibility | null): ContentVisibility =>
  exerciseVisibility === 'personal' ? 'personal' : 'public';
