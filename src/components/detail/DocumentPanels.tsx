import { ReactNode } from 'react';

import { t } from '@/i18n';
export interface DocumentFact {
  label: string;
  value: ReactNode;
}

/** La présentation écrite par l'auteur, sous le document. */
export const DocumentDescription = ({ description }: { description?: string }) =>
  description?.trim() ? (
    <section aria-labelledby="description">
      <h2 id="description" className="text-lg">
        {t('Description')}
      </h2>
      <p className="mt-3 max-w-3xl whitespace-pre-line leading-relaxed text-foreground/85">{description}</p>
    </section>
  ) : null;
