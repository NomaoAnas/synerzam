import { ReactNode, useMemo, useState } from 'react';
import { Search, type LucideIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { EmptyState } from '@/components/common/EmptyState';
import { StudioDocumentCard } from './StudioDocumentCard';
import { resolveThumbnail } from '@/lib/thumbnails';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import type { Course, Exercise } from '@/types';
import { cn } from '@/lib/utils';

import { plural, t } from '@/i18n';
type Visibility = 'all' | 'public' | 'private';

const VISIBILITY: { value: Visibility; label: string }[] = [
  { value: 'all', get label() { return t('Tous'); } },
  { value: 'public', get label() { return t('Publics'); } },
  { value: 'private', get label() { return t('Privés'); } },
];

interface StudioDocumentGridProps<T extends Course | Exercise> {
  items: T[];
  loading: boolean;
  stats: ContentStatsMap;
  hrefFor: (item: T) => string;
  examLabelFor?: (item: T) => string | undefined;
  searchPlaceholder: string;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction: ReactNode;
  onEdit: (item: T) => void;
  onDelete: (item: T) => Promise<void>;
  deleteWarning: string;
}

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    // Retire les accents décomposés par NFD : « évaluation » trouve « evaluation »
    .replace(/[̀-ͯ]/g, '');

const dateOf = (item: Course | Exercise) => new Date(item.publishedAt || item.createdAt || 0).getTime();

/**
 * Documents d'un auteur, en cartes.
 *
 * Une recherche et un filtre de diffusion (public, privé, personnel) suffisent à retrouver un document
 * dans son propre fonds ; les plus récents viennent en premier.
 */
export function StudioDocumentGrid<T extends Course | Exercise>({
  items,
  loading,
  stats,
  hrefFor,
  examLabelFor,
  searchPlaceholder,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
  onEdit,
  onDelete,
  deleteWarning,
}: StudioDocumentGridProps<T>) {
  const [query, setQuery] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('all');
  const [pending, setPending] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);

  const visible = useMemo(() => {
    const term = normalize(query.trim());
    return items
      .filter((item) => {
        if (visibility !== 'all' && (item.visibility ?? 'public') !== visibility) return false;
        return !term || normalize(`${item.title} ${item.description ?? ''}`).includes(term);
      })
      .sort((a, b) => dateOf(b) - dateOf(a));
  }, [items, query, visibility]);

  const confirmDelete = async () => {
    if (!pending) return;
    setDeleting(true);
    try {
      await onDelete(pending);
      setPending(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" aria-hidden>
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="aspect-[4/3] animate-pulse bg-muted" />
            <div className="space-y-2.5 p-4">
              <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-muted pt-2" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        className="bg-card"
      />
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-9 bg-card pl-9"
          />
        </div>

        <div role="radiogroup" aria-label={t('Visibilité')} className="inline-flex w-fit rounded-full border border-border bg-card p-0.5">
          {VISIBILITY.map(({ value, label }) => {
            const active = visibility === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setVisibility(value)}
                className={cn(
                  'h-8 rounded-full px-3.5 text-sm font-medium transition-colors',
                  active ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        <p className="text-sm text-muted-foreground sm:ml-auto" aria-live="polite">
          {plural(visible.length, '{{count}} document', '{{count}} documents')}
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
          {t('Aucun document ne correspond.')}{' '}
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setVisibility('all');
            }}
            className="font-semibold text-primary hover:underline"
          >
            {t('Effacer les filtres')}
          </button>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {visible.map((item) => (
            <li key={item.id}>
              <StudioDocumentCard
                href={hrefFor(item)}
                title={item.title}
                discipline={item.discipline}
                fileType={item.typeFile}
                thumbnail={resolveThumbnail(item)}
                publishedAt={item.publishedAt || item.createdAt}
                visibility={item.visibility ?? 'public'}
                hasCorrection={'hasCorrection' in item ? item.hasCorrection : undefined}
                examLabel={examLabelFor?.(item)}
                stats={stats[item.id]}
                onEdit={() => onEdit(item)}
                onDelete={() => setPending(item)}
              />
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Supprimer « {{title}} » ?', { title: pending?.title })}</AlertDialogTitle>
            <AlertDialogDescription>{deleteWarning}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t('Annuler')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                confirmDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? t('Suppression…') : t('Supprimer définitivement')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
