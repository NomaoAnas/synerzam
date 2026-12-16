import { Component, type ErrorInfo, type ReactNode } from 'react';

import { t } from '@/i18n';
interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Rattrape les erreurs de rendu.
 *
 * Sans cette frontière, une seule exception dans un composant vide la page :
 * l'utilisateur voit un écran blanc, sans la moindre indication. Ici il reste
 * au moins un message et un moyen de repartir.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erreur de rendu', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="max-w-md text-center">
          <span className="eyebrow">{t('Erreur')}</span>
          <h1 className="mt-3 text-2xl">{t('Quelque chose s\'est mal passé')}</h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {t('La page n\'a pas pu s\'afficher. Rechargez pour réessayer — si le problème persiste, le détail ci-dessous aide à le diagnostiquer.')}
          </p>

          <button
            onClick={() => window.location.reload()}
            className="mt-8 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            {t('Recharger la page')}
          </button>

          <details className="mt-8 text-left">
            <summary className="cursor-pointer text-xs text-muted-foreground">{t('Détail technique')}</summary>
            <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-muted p-3 text-left text-xs text-muted-foreground">
              {error.message}
            </pre>
          </details>
        </div>
      </div>
    );
  }
}
