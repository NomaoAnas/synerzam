import { useEffect, useState } from 'react';

import { t } from '@/i18n';
/** Quelques mots pendant l'attente ; le dernier reste affiché. */
const CAPTIONS = ['Ouverture de la bibliothèque…', 'On range les fiches…', 'On taille les crayons…', 'Presque prêt…'];

/**
 * Écran d'ouverture, le temps que la session se charge.
 *
 * Même dessin que l'écran posé dans index.html avant le JavaScript (classes
 * « boot », stylées là-bas) : l'un prend le relais de l'autre sans saut. Le
 * logo respire, trois pages se soulèvent tour à tour.
 */
export const BootScreen = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setIndex((current) => Math.min(current + 1, CAPTIONS.length - 1)), 1400);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="boot" role="status" aria-live="polite">
      <div className="boot-inner">
        <div className="boot-mark">
          <img className="boot-logo-light" src="/logosansbg.png" alt="" />
          <img className="boot-logo-dark" src="/logosansbg-dark.png" alt="" />
        </div>
        <div className="boot-name">{t('SynerZam')}</div>
        <div className="boot-pages" aria-hidden>
          {[0, 1, 2].map((page) => (
            <div key={page} className="boot-page">
              <span />
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
        <div className="boot-caption">{t(CAPTIONS[index])}</div>
      </div>
    </div>
  );
};
