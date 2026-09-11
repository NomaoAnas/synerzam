import { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { DocumentWall } from '@/components/auth/DocumentWall';

interface AuthLayoutProps {
  title: string;
  description?: string;
  children: ReactNode;
  /** Lien de bascule vers l'autre page (connexion ↔ inscription). */
  footer?: ReactNode;
}

const PROMISES = [
  "Cours, exercices et sujets d'examen déposés par la communauté",
  'Lecture sur place et téléchargement gratuit',
  'Vos documents en public, ou réservés à qui a le code',
];

/**
 * Gabarit des pages de connexion et d'inscription.
 *
 * Le formulaire à gauche, sur fond blanc comme le reste du site. À droite, le
 * fonds lui-même : un mur de vraies pages qui défilent, avec en surimpression
 * ce que le compte apporte.
 */
export const AuthLayout = ({ title, description, children, footer }: AuthLayoutProps) => (
  <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
    <div className="flex items-center justify-center px-4 py-10 sm:px-8 md:py-14">
      <div className="w-full max-w-[26rem]">
        <h1 className="text-[1.75rem] leading-tight md:text-[2rem]">{title}</h1>
        {description && <p className="mt-2 text-base text-muted-foreground">{description}</p>}

        <div className="mt-8">{children}</div>

        {footer && (
          <div className="mt-8 border-t border-border pt-6 text-center text-sm text-muted-foreground">{footer}</div>
        )}
      </div>
    </div>

    <aside className="relative hidden overflow-hidden bg-surface lg:block" aria-label="Ce que propose RabaNet">
      <DocumentWall />

      <div className="absolute inset-x-10 bottom-10 rounded-2xl border border-border bg-background/90 p-6 shadow-warm-lg backdrop-blur-md">
        <p className="text-xl font-bold leading-snug">La bibliothèque de ceux qui apprennent.</p>
        <ul className="mt-4 space-y-2">
          {PROMISES.map((text) => (
            <li key={text} className="flex items-start gap-2.5 text-sm text-muted-foreground">
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  </div>
);
