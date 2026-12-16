import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

import { t } from '@/i18n';
/** Bascule clair / sombre. Le choix est mémorisé par next-themes. */
export const ThemeToggle = ({ className }: { className?: string }) => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? t('Passer en thème clair') : t('Passer en thème sombre')}
      title={isDark ? t('Thème clair') : t('Thème sombre')}
    >
      <Sun
        className="h-[1.15rem] w-[1.15rem] rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0"
        aria-hidden
      />
      <Moon
        className="absolute h-[1.15rem] w-[1.15rem] rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100"
        aria-hidden
      />
    </Button>
  );
};
