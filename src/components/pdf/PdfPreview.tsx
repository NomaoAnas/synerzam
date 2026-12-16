import { BookOpen, FileWarning, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PdfPage } from './PdfPages';
import { usePdfDocument, useWidth } from './usePdf';

import { t } from '@/i18n';
interface PdfPreviewProps {
  url: string;
  name: string;
  /** Ouvre le document en entier, en plein écran. */
  onOpen: () => void;
}

/** Nombre de pages montrées dans la fiche ; la suite s'ouvre en plein écran. */
const PREVIEW_PAGES = 2;

/**
 * Aperçu d'un PDF dans sa fiche : les deux premières pages, qui s'estompent,
 * et l'invitation à ouvrir le document en entier.
 */
export const PdfPreview = ({ url, name, onOpen }: PdfPreviewProps) => {
  const { doc, error, retry } = usePdfDocument(url);
  const [ref, available] = useWidth<HTMLDivElement>();
  // Une colonne de lecture confortable, jamais plus large que la fiche.
  const width = Math.min(available, 760);
  const pages = doc ? Math.min(doc.numPages, PREVIEW_PAGES) : PREVIEW_PAGES;
  const total = doc?.numPages ?? 0;

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <FileWarning className="h-8 w-8 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">{t('L’aperçu de « {{name}} » n’a pas pu être affiché.', { name })}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" className="rounded-full" onClick={retry}>
            {t('Réessayer')}
          </Button>
          <Button className="rounded-full" onClick={onOpen}>
            <BookOpen className="h-4 w-4" aria-hidden />
            {t('Ouvrir le document')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <div className="flex flex-col items-center gap-4 py-4" aria-busy={!doc}>
        {width > 0 &&
          (doc
            ? Array.from({ length: pages }, (_, index) => (
                <PdfPage key={index} doc={doc} pageNumber={index + 1} width={width} eager className="rounded-sm" />
              ))
            : Array.from({ length: PREVIEW_PAGES }, (_, index) => (
                <div
                  key={index}
                  className="animate-pulse rounded-sm bg-muted"
                  style={{ width, height: width * 1.414 }}
                  aria-hidden
                />
              )))}
      </div>

      {/* La seconde page s'estompe : on devine la suite, on l'ouvre en plein écran. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-surface via-surface/85 to-transparent" />
      <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 px-4 text-center">
        <Button onClick={onOpen} size="lg" className="h-12 rounded-full px-7 text-base shadow-warm-lg" disabled={!doc}>
          {doc ? <BookOpen className="h-5 w-5" aria-hidden /> : <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
          {t('Ouvrir le document')}
        </Button>
        {total > 0 && (
          <p className="text-sm font-medium text-muted-foreground">
            {total > PREVIEW_PAGES ? t('{{total}} pages · lecture en plein écran', { total }) : t('Lecture en plein écran')}
          </p>
        )}
      </div>
    </div>
  );
};
