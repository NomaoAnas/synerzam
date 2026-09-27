import { Link } from 'react-router-dom';
import { libraryPath } from '@/lib/library';
import { BrandMark } from '@/components/common/BrandMark';

const LINKS = [
  { to: libraryPath(), label: 'Bibliothèque' },
  { to: '/application', label: 'Application' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Confidentialité' },
  { to: '/terms', label: 'Conditions' },
];

/** Pied de page minimal : la marque, quelques liens, le copyright. */
export const Footer = () => (
  <footer className="mt-24 border-t border-border">
    <div className="page-container flex flex-col items-center gap-5 py-8 text-sm md:flex-row md:justify-between">
      <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
        <BrandMark className="h-7 w-7 shrink-0" />
        SynerZam
      </Link>

      <nav aria-label="Pied de page" className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        {LINKS.map(({ to, label }) => (
          <Link key={to} to={to} className="text-muted-foreground transition-colors hover:text-foreground">
            {label}
          </Link>
        ))}
      </nav>

      <p className="text-muted-foreground">© {new Date().getFullYear()} Sahel Soft Edge</p>
    </div>
  </footer>
);
