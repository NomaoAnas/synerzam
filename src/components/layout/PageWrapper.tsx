import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageWrapperProps {
  children: ReactNode;
  /**
   * Conservé pour compatibilité : le contenu était auparavant posé dans une
   * carte blanche flottante. Le papier chaud sert désormais de fond, la carte
   * n'a plus lieu d'être.
   */
  withWhiteContainer?: boolean;
  className?: string;
}

/** Gabarit de page : largeur de lecture contenue et respiration verticale. */
export const PageWrapper = ({ children, className }: PageWrapperProps) => (
  <div className={cn('page-container py-10 md:py-14', className)}>{children}</div>
);
