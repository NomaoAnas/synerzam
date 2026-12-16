import { Link } from 'react-router-dom';
import { BrandMark } from '@/components/common/BrandMark';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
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
    aria-label={t('SynerZam — accueil')}
    className={cn('group inline-flex items-center gap-2', className)}
  >
    <BrandMark
      className={cn(
        'shrink-0 transition-transform duration-200 group-hover:-rotate-6',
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
        {t('SynerZam')}
      </span>
    )}
  </Link>
);
