import { Link } from 'react-router-dom';
import { libraryPath } from '@/lib/library';
import { BrandMark } from '@/components/common/BrandMark';

import { t } from '@/i18n';
const LINKS = [
  { to: libraryPath(), get label() { return t('Bibliothèque'); } },
  { to: '/application', get label() { return t('Application'); } },
  { to: '/contact', get label() { return t('Contact'); } },
  { to: '/privacy', get label() { return t('Confidentialité'); } },
  { to: '/terms', get label() { return t('Conditions'); } },
];

/** Pied de page minimal : la marque, quelques liens, le copyright. */
export const Footer = () => (
  <footer className="mt-24 border-t border-border">
    <div className="page-container flex flex-col items-center gap-5 py-8 text-sm md:flex-row md:justify-between">
      <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
        <BrandMark className="h-7 w-7 shrink-0" />
        {t('SynerZam')}
      </Link>

      <nav aria-label={t('Pied de page')} className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        {LINKS.map(({ to, label }) => (
          <Link key={to} to={to} className="text-muted-foreground transition-colors hover:text-foreground">
            {label}
          </Link>
        ))}
      </nav>

      <p className="text-muted-foreground">{t('© {{value}} Ostrivan', { value: new Date().getFullYear() })}</p>
    </div>
  </footer>
);
