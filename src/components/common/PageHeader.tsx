import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  /** Sur-titre en petites capitales */
  eyebrow?: string;
  title: string;
  description?: string;
  /** Actions alignées à droite sur grand écran */
  actions?: ReactNode;
  className?: string;
}

/** En-tête de page : sur-titre, filet d'accent, titre serif, chapô. */
export const PageHeader = ({ eyebrow, title, description, actions, className }: PageHeaderProps) => (
  <header className={cn('flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between', className)}>
    <div className="max-w-2xl">
      {eyebrow && (
        <div className="mb-3 flex items-center gap-3">
          <span className="rule-accent" aria-hidden />
          <span className="eyebrow">{eyebrow}</span>
        </div>
      )}
      <h1>{title}</h1>
      {description && <p className="mt-3 text-base leading-relaxed text-muted-foreground">{description}</p>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </header>
);
