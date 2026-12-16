import { useEffect, useRef, useState } from 'react';
import { loadPdfJs } from '@/lib/thumbnails';

type PdfJs = Awaited<ReturnType<typeof loadPdfJs>>;
export type PdfDocument = Awaited<ReturnType<PdfJs['getDocument']>['promise']>;

/**
 * Documents déjà ouverts, par adresse : l'aperçu et la liseuse plein écran
 * partagent le même téléchargement.
 */
const opened = new Map<string, Promise<PdfDocument>>();

const openPdf = (url: string): Promise<PdfDocument> => {
  let pending = opened.get(url);
  if (!pending) {
    pending = loadPdfJs().then((pdfjs) => pdfjs.getDocument({ url }).promise);
    // Un échec ne reste pas en mémoire : un nouvel essai repart de zéro.
    pending.catch(() => opened.delete(url));
    opened.set(url, pending);
  }
  return pending;
};

/** Ouvre un PDF pour l'afficher page à page. */
export const usePdfDocument = (url: string) => {
  const [state, setState] = useState<{ doc?: PdfDocument; error?: unknown }>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setState({});
    openPdf(url).then(
      (doc) => alive && setState({ doc }),
      (error) => alive && setState({ error }),
    );
    return () => {
      alive = false;
    };
  }, [url, attempt]);

  return { ...state, retry: () => setAttempt((count) => count + 1) };
};

/** Largeur disponible d'un élément, suivie quand la fenêtre change. */
export const useWidth = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
};

