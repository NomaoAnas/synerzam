import { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/** État vide : dit ce qui manque et quoi faire ensuite, jamais une page blanche. */
export const EmptyState = ({ icon: Icon, title, description, action, className }: EmptyStateProps) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface/60 px-6 py-16 text-center',
      className,
    )}
  >
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background">
      <Icon className="h-5 w-5 text-muted-foreground" aria-hidden />
    </div>
    <h3 className="text-base font-semibold">{title}</h3>
    {description && <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);
