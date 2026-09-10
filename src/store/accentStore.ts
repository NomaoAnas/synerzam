import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_ACCENT } from '@/lib/accents';

interface AccentState {
  accent: string;
  setAccent: (accent: string) => void;
}

/**
 * Couleur d'accent choisie par le visiteur.
 *
 * Conservée dans le navigateur : c'est un réglage d'affichage personnel, il n'a
 * pas à voyager jusqu'au serveur ni à dépendre d'un compte.
 */
export const useAccentStore = create<AccentState>()(
  persist(
    (set) => ({
      accent: DEFAULT_ACCENT,
      setAccent: (accent) => set({ accent }),
    }),
    { name: 'rabanet-accent' },
  ),
);
