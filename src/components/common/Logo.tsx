import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  /** Masque le mot-symbole : utile sur très petits écrans. */
  markOnly?: boolean;
  size?: 'sm' | 'md';
}

/** Logotype SynerZam : le monogramme dessiné, suivi du nom. */
export const Logo = ({ className, markOnly = false, size = 'md' }: LogoProps) => (
  <Link
    to="/"
    aria-label="SynerZam — accueil"
    className={cn('group inline-flex items-center gap-2', className)}
  >
    <img
      src="/logo.png"
      alt=""
      width={40}
      height={40}
      className={cn(
        'shrink-0 object-contain transition-transform duration-200 group-hover:-rotate-6',
        size === 'md' ? 'h-10 w-10' : 'h-8 w-8',
      )}
    />
    {!markOnly && (
      <span
        className={cn(
          'font-display font-semibold tracking-tight text-foreground',
          size === 'md' ? 'text-xl' : 'text-base',
        )}
      >
        SynerZam
      </span>
    )}
  </Link>
);
