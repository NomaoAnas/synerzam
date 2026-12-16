import { Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LANGS, setLang, t, useLang } from '@/i18n';
import { cn } from '@/lib/utils';

/**
 * Bascule français / anglais. Le bouton annonce la langue proposée (« EN »
 * sur le site en français) ; le choix est mémorisé sur l'appareil.
 */
export const LanguageToggle = ({ className, withLabel = false }: { className?: string; withLabel?: boolean }) => {
  const lang = useLang();
  const next = LANGS.find((entry) => entry.value !== lang) ?? LANGS[0];

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLang(next.value)}
      lang={next.value}
      aria-label={next.value === 'en' ? 'Switch to English' : 'Passer en français'}
      title={t('Langue')}
      className={cn('h-9 gap-1.5 px-2.5 font-semibold', className)}
    >
      <Globe className="h-4 w-4" aria-hidden />
      {withLabel ? next.label : next.short}
    </Button>
  );
};
