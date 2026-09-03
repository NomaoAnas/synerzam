import { ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Edit, Eye, Heart, Lock, MoreVertical, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { getDiscipline, getFileType, formatCount, formatDate } from '@/lib/content';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TableRowItem {
  id: string;
  title: string;
  discipline?: string;
  typeFile?: string;
  visibility?: string;
  publishedAt?: string;
  createdAt?: string;
}

interface ContentTableProps<T extends TableRowItem> {
  items: T[];
  loading: boolean;
  stats: ContentStatsMap;
  /** Base du lien vers la fiche publique, par exemple `/courses`. */
  hrefBase: string;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction: ReactNode;
  onEdit: (item: T) => void;
  onDelete: (item: T) => Promise<void>;
  deleteWarning: string;
}

/**
 * Liste des documents d'un auteur.
 *
 * Tableau au-delà de `md`, cartes empilées en dessous : un tableau à neuf
 * colonnes est illisible sur téléphone.
 */
export function ContentTable<T extends TableRowItem>({
  items,
  loading,
  stats,
  hrefBase,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
  onEdit,
  onDelete,
  deleteWarning,
}: ContentTableProps<T>) {
  const [pending, setPending] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);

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
      <div className="space-y-2" aria-hidden>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-16 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} action={emptyAction} />
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border border-border">
        {/* En-têtes, écrans moyens et plus */}
        <div className="hidden grid-cols-[1fr_auto_auto_auto] items-center gap-4 border-b border-border bg-surface px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:grid">
          <span>Document</span>
          <span className="w-24 text-right">Consultations</span>
          <span className="w-28 text-right">Téléchargements</span>
          <span className="w-10" />
        </div>

        <ul className="divide-y divide-border">
          {items.map((item) => {
            const subject = getDiscipline(item.discipline);
            const file = getFileType(item.typeFile);
            const itemStats = stats[item.id];
            const isPrivate = item.visibility === 'private';

            return (
              <li
                key={item.id}
                className="grid grid-cols-[1fr_auto] items-center gap-4 bg-card px-5 py-3.5 transition-colors hover:bg-accent/40 md:grid-cols-[1fr_auto_auto_auto]"
              >
                <div className="min-w-0">
                  <Link
                    to={`${hrefBase}/${item.id}`}
                    className="block truncate font-medium transition-colors hover:text-primary"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span className={cn('font-medium', subject.text)}>{subject.label}</span>
                    <span aria-hidden>·</span>
                    <span>{file.label}</span>
                    <span aria-hidden>·</span>
                    <span>{formatDate(item.publishedAt || item.createdAt)}</span>
                    {isPrivate && (
                      <span className="inline-flex items-center gap-1 text-warning">
                        <Lock className="h-3 w-3" aria-hidden />
                        Privé
                      </span>
                    )}
                  </p>
                  {/* Compteurs en ligne sur petits écrans */}
                  <p className="mt-2 flex items-center gap-4 text-xs text-muted-foreground font-numeric md:hidden">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" aria-hidden />
                      {formatCount(itemStats?.viewsCount)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Download className="h-3.5 w-3.5" aria-hidden />
                      {formatCount(itemStats?.downloadCount)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5" aria-hidden />
                      {formatCount(itemStats?.likeCount)}
                    </span>
                  </p>
                </div>

                <span className="hidden w-24 text-right text-sm font-numeric md:block">
                  {formatCount(itemStats?.viewsCount)}
                </span>
                <span className="hidden w-28 text-right text-sm font-numeric md:block">
                  {formatCount(itemStats?.downloadCount)}
                </span>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Actions sur ${item.title}`}>
                      <MoreVertical className="h-4 w-4" aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link to={`${hrefBase}/${item.id}`}>
                        <Eye className="h-4 w-4" aria-hidden />
                        Voir la fiche
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEdit(item)}>
                      <Edit className="h-4 w-4" aria-hidden />
                      Modifier
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setPending(item)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Supprimer
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      </div>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer « {pending?.title} » ?</AlertDialogTitle>
            <AlertDialogDescription>{deleteWarning}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                confirmDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Suppression…' : 'Supprimer définitivement'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
