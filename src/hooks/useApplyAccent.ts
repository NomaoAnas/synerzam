import { useEffect } from 'react';
import { useTheme } from 'next-themes';
import { applyAccent } from '@/lib/accents';
import { useAccentStore } from '@/store/accentStore';

/**
 * Applique l'accent choisi, et le réapplique quand le thème bascule —
 * chaque teinte a une déclinaison claire et une déclinaison sombre.
 * Doit être appelé sous le ThemeProvider.
 */
export const useApplyAccent = () => {
  const accent = useAccentStore((state) => state.accent);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    applyAccent(accent, resolvedTheme === 'dark');
  }, [accent, resolvedTheme]);
};
