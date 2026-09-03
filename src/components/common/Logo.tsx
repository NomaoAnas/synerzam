import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  /** Masque le mot-symbole : utile sur très petits écrans. */
  markOnly?: boolean;
  size?: 'sm' | 'md';
}

/**
 * Logotype RabaNet : monogramme sérif dans un cartouche terracotta.
 * Dessiné en code — il suit le thème et reste net à toute échelle.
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
        'grid shrink-0 place-items-center rounded-[6px] bg-primary font-display font-semibold leading-none text-primary-foreground transition-transform duration-200 group-hover:-rotate-3',
        size === 'md' ? 'h-9 w-9 text-lg' : 'h-7 w-7 text-sm',
      )}
    >
      R
    </span>
    {!markOnly && (
      <span
        className={cn(
          'font-display font-semibold tracking-tight text-foreground',
          size === 'md' ? 'text-xl' : 'text-base',
        )}
      >
        RabaNet
      </span>
    )}
  </Link>
);
