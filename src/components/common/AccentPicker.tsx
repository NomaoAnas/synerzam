import { Check } from 'lucide-react';
import { ACCENTS } from '@/lib/accents';
import { useAccentStore } from '@/store/accentStore';
import { cn } from '@/lib/utils';

interface AccentPickerProps {
  className?: string;
  /** `menu` pour le menu du compte, `panel` pour la page Paramètres. */
  variant?: 'menu' | 'panel';
}

/** Choix de la couleur d'accent du site. */
export const AccentPicker = ({ className, variant = 'menu' }: AccentPickerProps) => {
  const { accent, setAccent } = useAccentStore();

  return (
    <div
      className={cn('flex flex-wrap gap-2', variant === 'panel' && 'gap-3', className)}
      role="radiogroup"
      aria-label="Couleur du site"
    >
      {ACCENTS.map((option) => {
        const selected = option.id === accent;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.label}
            title={option.label}
            onClick={() => setAccent(option.id)}
            className={cn(
              'grid place-items-center rounded-full border-2 transition-transform hover:scale-110',
              variant === 'panel' ? 'h-9 w-9' : 'h-7 w-7',
              selected ? 'border-foreground' : 'border-transparent',
            )}
          >
            <span
              className="grid h-full w-full place-items-center rounded-full"
              style={{ backgroundColor: `hsl(${option.light})` }}
            >
              {selected && (
                <Check
                  className={cn('text-background', variant === 'panel' ? 'h-4 w-4' : 'h-3.5 w-3.5')}
                  strokeWidth={3}
                  aria-hidden
                />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
