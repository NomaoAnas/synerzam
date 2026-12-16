import { Link } from 'react-router-dom';
import { libraryPath } from '@/lib/library';
import { Github, Globe, Linkedin } from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';

import { t } from '@/i18n';
const LINKS = [
  { to: libraryPath(), get label() { return t('Bibliothèque'); } },
  { to: '/application', get label() { return t('Application'); } },
  { to: '/contact', get label() { return t('Contact'); } },
  { to: '/privacy', get label() { return t('Confidentialité'); } },
  { to: '/terms', get label() { return t('Conditions'); } },
];

/** L'auteur du projet : profils publics, ouverts dans un nouvel onglet. */
const AUTHOR_LINKS = [
  { href: 'https://www.linkedin.com/in/hamissou-anas/', label: 'LinkedIn', Icon: Linkedin },
  { href: 'https://github.com/NomaoAnas', label: 'GitHub', Icon: Github },
  { href: 'https://nomao.vercel.app/', get label() { return t('Site personnel'); }, Icon: Globe },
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

    <div className="border-t border-border">
      <div className="page-container flex flex-col items-center gap-3 py-5 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <p>
          {t('Conçu et développé par')} <span className="font-medium text-foreground">Hamissou Nomao Anas</span>
        </p>
        <ul className="flex items-center gap-2">
          {AUTHOR_LINKS.map(({ href, label, Icon }) => (
            <li key={href}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </footer>
);
