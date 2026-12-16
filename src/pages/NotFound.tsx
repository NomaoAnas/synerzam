import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

import { libraryPath } from '@/lib/library';

import { t } from '@/i18n';
const SUGGESTIONS = [
  { to: libraryPath(), get label() { return t('Parcourir la bibliothèque'); } },
  { to: '/explore', get label() { return t('Explorer par matière'); } },
];

const NotFound = () => (
  <div className="page-container flex min-h-[calc(100vh-16rem)] items-center py-20">
    <div className="max-w-lg">
      <span className="eyebrow">{t('Erreur 404')}</span>
      <h1 className="mt-3">{t('Cette page n\'existe pas')}</h1>
      <p className="mt-4 text-base leading-relaxed text-muted-foreground">
        {t('Le lien est peut-être erroné, ou le document a été retiré par son auteur.')}
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link to="/">{t('Retour à l\'accueil')}</Link>
        </Button>
      </div>

      <ul className="mt-10 space-y-2 border-t border-border pt-6 text-sm">
        {SUGGESTIONS.map(({ to, label }) => (
          <li key={to}>
            <Link to={to} className="link-underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </div>
);

export default NotFound;
