import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { PdfDocument } from './usePdf';

import { t } from '@/i18n';
interface PdfPageProps {
  doc: PdfDocument;
  pageNumber: number;
  /** Largeur d'affichage, en pixels CSS. */
  width: number;
  /** Dessinée tout de suite, sans attendre d'être visible (aperçu). */
  eager?: boolean;
  className?: string;
}

/**
 * Une page dessinée sur un canevas, nette sur les écrans haute densité. Elle
 * réserve sa place à la bonne proportion avant d'être dessinée, et ne l'est
 * qu'en approchant de l'écran : un document de 200 pages reste léger.
 */
export const PdfPage = ({ doc, pageNumber, width, eager = false, className }: PdfPageProps) => {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(1.414);
  const [visible, setVisible] = useState(eager);
  const [drawn, setDrawn] = useState(false);

  // Proportion de la page, pour réserver sa hauteur avant le dessin.
  useEffect(() => {
    let alive = true;
    doc.getPage(pageNumber).then((page) => {
      const viewport = page.getViewport({ scale: 1 });
      if (alive) setRatio(viewport.height / viewport.width);
    });
    return () => {
      alive = false;
    };
  }, [doc, pageNumber]);

  useEffect(() => {
    if (eager || !holder.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setVisible(true), {
      rootMargin: '600px 0px',
    });
    observer.observe(holder.current);
    return () => observer.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!visible || width <= 0 || !canvas.current) return;
    let task: { cancel: () => void; promise: Promise<unknown> } | undefined;
    let alive = true;
    doc.getPage(pageNumber).then((page) => {
      if (!alive || !canvas.current) return;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const scale = (width / page.getViewport({ scale: 1 }).width) * density;
      const viewport = page.getViewport({ scale });
      const target = canvas.current;
      target.width = Math.round(viewport.width);
      target.height = Math.round(viewport.height);
      const context = target.getContext('2d');
      if (!context) return;
      task = page.render({ canvasContext: context, viewport });
      task.promise.then(() => alive && setDrawn(true)).catch(() => undefined);
    });
    return () => {
      alive = false;
      task?.cancel();
    };
  }, [doc, pageNumber, width, visible]);

  return (
    <div
      ref={holder}
      className={cn('relative overflow-hidden bg-white shadow-warm-md', className)}
      style={{ width, height: width * ratio }}
      data-page={pageNumber}
    >
      {!drawn && <div className="absolute inset-0 animate-pulse bg-muted" aria-hidden />}
      <canvas
        ref={canvas}
        className={cn('block h-full w-full transition-opacity duration-300', drawn ? 'opacity-100' : 'opacity-0')}
        aria-label={t('Page {{pageNumber}}', { pageNumber })}
      />
    </div>
  );
};
