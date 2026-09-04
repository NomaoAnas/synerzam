import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Download, Users } from 'lucide-react';

interface AuthLayoutProps {
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
  /** Lien de bascule affiché en bas du formulaire. */
  footer?: ReactNode;
}

const ARGUMENTS = [
  { icon: BookOpen, text: 'Déposez vos cours et exercices en quelques minutes.' },
  { icon: Download, text: 'Téléchargez librement ce que la communauté partage.' },
  { icon: Users, text: 'Gardez la main : public, ou réservé à qui vous voulez.' },
];

/**
 * Gabarit des pages de connexion et d'inscription.
 *
 * Deux colonnes : le formulaire sur le papier, un aplat d'encre à côté pour
 * rappeler ce que le compte apporte.
 */
export const AuthLayout = ({ eyebrow, title, description, children, footer }: AuthLayoutProps) => (
  <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
    <div className="flex items-center justify-center px-4 py-14 sm:px-8">
      <div className="w-full max-w-sm">
        <div className="mb-2 flex items-center gap-3">
          <span className="marker-rule" aria-hidden />
          <span className="eyebrow">{eyebrow}</span>
        </div>
        <h1 className="text-2xl md:text-3xl">{title}</h1>
        {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}

        <div className="mt-8">{children}</div>

        {footer && <div className="mt-8 border-t border-border pt-6 text-sm">{footer}</div>}
      </div>
    </div>

    {/* Colonne d'encre : masquée sur petit écran, où elle n'apporterait rien */}
    <aside className="hidden bg-ink px-12 py-14 text-ink-foreground lg:flex lg:flex-col lg:justify-center">
      <div className="max-w-md">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <span
            aria-hidden
            className="grid h-9 w-9 place-items-center rounded-[6px] bg-primary font-display text-lg font-semibold leading-none text-primary-foreground"
          >
            R
          </span>
          <span className="font-display text-xl font-semibold tracking-tight">RabaNet</span>
        </Link>

        <p className="mt-10 font-display text-2xl leading-snug">
          Un document utile ne vaut que s'il circule.
        </p>

        <ul className="mt-10 space-y-5">
          {ARGUMENTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3.5 text-sm text-ink-foreground/75">
              <Icon className="mt-0.5 h-[1.15rem] w-[1.15rem] shrink-0 text-primary" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  </div>
);
