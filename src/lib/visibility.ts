import type { ContentVisibility } from '@/types';

/**
 * Diffusion d'un document.
 *
 * - `public` : dans les listes, pour tout le monde ;
 * - `private` : absent des listes, il s'ouvre avec un code d'accès.
 *
 * Les règles Firestore refusent une requête de liste qui ne précise pas les
 * visibilités lues : toute liste passe par
 * `where('visibility', 'in', SHARED_VISIBILITIES)`.
 */
export const SHARED_VISIBILITIES: ContentVisibility[] = ['public', 'private'];

export const VISIBILITY_OPTIONS: { value: ContentVisibility; label: string; description: string }[] = [
  { value: 'public', label: 'Public', description: 'Dans la bibliothèque, pour tout le monde.' },
  {
    value: 'private',
    label: 'Privé',
    description: 'Absent des listes : il s’ouvre avec un code d’accès que vous partagez.',
  },
];

export const visibilityLabel = (value?: ContentVisibility | null): string =>
  VISIBILITY_OPTIONS.find((option) => option.value === value)?.label ?? 'Public';

/** La correction rejoint la bibliothèque, comme son exercice. */
export const correctionVisibilityFor = (): ContentVisibility => 'public';
