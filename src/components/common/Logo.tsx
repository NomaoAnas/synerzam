import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  /** Masque le mot-symbole : utile sur très petits écrans. */
  markOnly?: boolean;
  size?: 'sm' | 'md';
}

/**
 * Logotype RabaNet : le monogramme est posé sur une pastille d'encre, et le
 * mot porte le trait de surligneur qui sert de signature au site.
 */
export const Logo = ({ className, markOnly = false, size = 'md' }: LogoProps) => (
  <Link
    to="/"
    aria-label="RabaNet — accueil"
    className={cn('group inline-flex items-center gap-2.5', className)}
  >
    <span
      aria-hidden
      className={cn(
        'relative grid shrink-0 place-items-center rounded-full bg-primary font-display font-bold leading-none text-primary-foreground',
        size === 'md' ? 'h-9 w-9 text-base' : 'h-7 w-7 text-sm',
      )}
    >
      R
      <span
        className={cn(
          'absolute -bottom-0.5 -right-0.5 rounded-full bg-highlight transition-transform duration-150 group-hover:scale-125',
          size === 'md' ? 'h-3 w-3' : 'h-2.5 w-2.5',
        )}
      />
    </span>
    {!markOnly && (
      <span
        className={cn(
          'font-display font-bold tracking-tight text-foreground',
          size === 'md' ? 'text-xl' : 'text-base',
        )}
      >
        RabaNet
      </span>
    )}
  </Link>
);
