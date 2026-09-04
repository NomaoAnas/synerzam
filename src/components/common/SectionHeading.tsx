import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  title: string;
  description?: string;
  linkTo?: string;
  linkLabel?: string;
  className?: string;
}

/** Titre de section avec filet de séparation et lien « tout voir ». */
export const SectionHeading = ({ title, description, linkTo, linkLabel, className }: SectionHeadingProps) => (
  <div className={cn('mb-8 border-b border-border pb-4', className)}>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <span className="marker-rule mb-3" aria-hidden />
        <h2 className="text-xl md:text-2xl">{title}</h2>
        {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {linkTo && (
        <Link
          to={linkTo}
          className="group inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {linkLabel ?? 'Tout voir'}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  </div>
);
