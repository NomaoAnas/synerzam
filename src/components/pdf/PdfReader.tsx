import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileWarning, Loader2, Minus, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PdfPage } from './PdfPages';
import { usePdfDocument, useWidth } from './usePdf';

import { t } from '@/i18n';
interface PdfReaderProps {
  url: string;
  name: string;
  onClose: () => void;
  onDownload?: () => void;
}

const ZOOMS = [0.75, 1, 1.25, 1.5, 2];

/**
 * Liseuse plein écran : toutes les pages à la suite, dessinées en approchant,
 * la page courante, le zoom, le téléchargement si l'auteur l'autorise.
 * Échap ferme, comme le bouton.
 */
export const PdfReader = ({ url, name, onClose, onDownload }: PdfReaderProps) => {
  const { doc, error, retry } = usePdfDocument(url);
  // Largeur mesurée sur la zone qui défile : zoomée, la page peut la dépasser.
  const [scroller, available] = useWidth<HTMLDivElement>();
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const width = Math.max(0, Math.min(available - 32, 900) * zoom);

  // Plein écran : la page du dessous ne défile plus, Échap ferme.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  // Page courante : celle qui occupe le milieu de l'écran.
  useEffect(() => {
    const root = scroller.current;
    if (!root || !doc) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setPage(Number((entry.target as HTMLElement).dataset.page));
        }
      },
      { root, rootMargin: '-45% 0px -45% 0px' },
    );
    root.querySelectorAll('[data-page]').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [doc, width, scroller]);

  const zoomIndex = ZOOMS.indexOf(zoom);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Lecture de {{name}}', { name })}
      className="fixed inset-0 z-[80] flex animate-page-in flex-col bg-ink text-ink-foreground"
    >
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-ink-foreground/10 px-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          {doc && (
            <p className="font-numeric text-xs text-ink-foreground/60">
              {t('Page {{page}} sur {{numPages}}', { page, numPages: doc.numPages })}
            </p>
          )}
        </div>
        <div className="hidden items-center gap-1 sm:flex">
          <Button
            size="icon"
            variant="ghost"
            aria-label={t('Réduire')}
            disabled={zoomIndex <= 0}
            onClick={() => setZoom(ZOOMS[zoomIndex - 1])}
            className="h-9 w-9 rounded-full text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
          >
            <Minus className="h-4 w-4" aria-hidden />
          </Button>
          <span className="w-12 text-center font-numeric text-xs">{Math.round(zoom * 100)} %</span>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t('Agrandir')}
            disabled={zoomIndex >= ZOOMS.length - 1}
            onClick={() => setZoom(ZOOMS[zoomIndex + 1])}
            className="h-9 w-9 rounded-full text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
          >
            <Plus className="h-4 w-4" aria-hidden />
          </Button>
        </div>
        {onDownload && (
          <Button
            size="sm"
            variant="ghost"
            onClick={onDownload}
            className="h-9 rounded-full text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
          >
            <Download className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{t('Télécharger')}</span>
          </Button>
        )}
        <Button
          size="icon"
          onClick={onClose}
          aria-label={t('Fermer')}
          className="h-9 w-9 rounded-full bg-ink-foreground/10 text-ink-foreground hover:bg-ink-foreground/20"
        >
          <X className="h-5 w-5" aria-hidden />
        </Button>
      </header>

      <div ref={scroller} className="flex-1 overflow-auto">
        <div className="flex min-h-full w-max min-w-full flex-col items-center gap-4 px-4 py-6">
          {error ? (
            <div className="m-auto flex flex-col items-center gap-3 text-center">
              <FileWarning className="h-8 w-8 text-ink-foreground/60" aria-hidden />
              <p className="text-sm text-ink-foreground/75">{t('Ce document n’a pas pu être affiché.')}</p>
              <Button variant="secondary" className="rounded-full" onClick={retry}>
                {t('Réessayer')}
              </Button>
            </div>
          ) : !doc ? (
            <Loader2 className="m-auto h-8 w-8 animate-spin text-ink-foreground/60" aria-label={t('Chargement du document')} />
          ) : (
            width > 0 &&
            Array.from({ length: doc.numPages }, (_, index) => (
              <PdfPage key={index} doc={doc} pageNumber={index + 1} width={width} eager={index < 2} className="rounded-sm" />
            ))
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};
