import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { DISCIPLINES } from '@/lib/content';
import { libraryPath } from '@/lib/library';
import { BrandMark } from '@/components/common/BrandMark';

const NAVIGATION = [
  { to: libraryPath(), label: 'Bibliothèque' },
  { to: libraryPath({ kinds: ['course'] }), label: 'Cours' },
  { to: libraryPath({ kinds: ['exercise'] }), label: 'Exercices' },
  { to: libraryPath({ kinds: ['exam'] }), label: 'Sujets' },
  { to: libraryPath({ kinds: ['book'] }), label: 'Ouvrages' },
  { to: '/explore', label: 'Explorer' },
];

const RESOURCES = [
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Confidentialité' },
  { to: '/terms', label: "Conditions d'utilisation" },
  { to: '/application', label: 'Application Android' },
];

const FOOTER_DISCIPLINES = DISCIPLINES.filter((d) => d.value !== 'autre').slice(0, 8);

/** Pied de page : aplat d'encre profonde qui referme la page. */
export const Footer = () => (
  <footer className="mt-24 bg-ink text-ink-foreground">
    <div className="page-container py-14">
      <div className="grid gap-10 md:grid-cols-12">
        {/* Marque */}
        <div className="md:col-span-4">
          <div className="flex items-center gap-2.5">
            <BrandMark tone="dark" className="h-10 w-10 shrink-0" />
            <span className="font-display text-xl font-semibold tracking-tight">SynerZam</span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-foreground/70">
            La bibliothèque partagée des enseignants et des élèves. Déposez un document, il devient utile
            à quelqu'un d'autre.
          </p>
        </div>

        {/* Navigation */}
        <nav className="md:col-span-2" aria-label="Navigation du pied de page">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-foreground/50">
            Parcourir
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {NAVIGATION.map(({ to, label }) => (
              <li key={to}>
                <Link to={to} className="text-ink-foreground/75 transition-colors hover:text-ink-foreground">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Disciplines */}
        <nav className="md:col-span-3" aria-label="Disciplines">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-foreground/50">
            Disciplines
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
            {FOOTER_DISCIPLINES.map(({ value, label }) => (
              <li key={value}>
                <Link
                  to={libraryPath({ disciplines: [value] })}
                  className="text-ink-foreground/75 transition-colors hover:text-ink-foreground"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Contact */}
        <div className="md:col-span-3">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-foreground/50">
            Contact
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-foreground/75">
            <li>
              <a
                href="mailto:synerzam@gmail.com"
                className="flex items-center gap-2 transition-colors hover:text-ink-foreground"
              >
                <Mail className="h-4 w-4 shrink-0 text-ink-foreground/50" aria-hidden />
                synerzam@gmail.com
              </a>
            </li>
            <li>
              <a href="tel:+21652098223" className="flex items-center gap-2 transition-colors hover:text-ink-foreground">
                <Phone className="h-4 w-4 shrink-0 text-ink-foreground/50" aria-hidden />
                +216 52 098 223
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-ink-foreground/50" aria-hidden />
              Monastir, Tunisie
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-12 flex flex-col gap-3 border-t border-ink-foreground/15 pt-6 text-xs text-ink-foreground/55 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} Sahel Soft Edge. Tous droits réservés.</p>
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {RESOURCES.map(({ to, label }) => (
            <Link key={to} to={to} className="transition-colors hover:text-ink-foreground">
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  </footer>
);
