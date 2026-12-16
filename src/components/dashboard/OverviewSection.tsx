import { Link } from 'react-router-dom';
import { BookOpen, Download, Eye, FileEdit, GraduationCap, Heart, Library, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/EmptyState';
import { DocumentThumb } from '@/components/documents/DocumentThumb';
import type { PublishKind } from '@/components/modals/PublishChoiceDialog';
import { formatCount, getDiscipline } from '@/lib/content';
import { examLabel, exercisePath, isExam } from '@/lib/exams';
import { bookLabel, coursePath, isBook } from '@/lib/books';
import { resolveThumbnail } from '@/lib/thumbnails';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import type { Course, Exercise } from '@/types';
import { cn } from '@/lib/utils';

import { plural, t } from '@/i18n';
interface OverviewSectionProps {
  userName?: string;
  /** Cours et ouvrages confondus. */
  courses: Course[];
  /** Exercices et sujets confondus. */
  exercises: Exercise[];
  courseStats: ContentStatsMap;
  exerciseStats: ContentStatsMap;
  onPublish: (kind?: PublishKind) => void;
}

const QUICK_PUBLISH: { kind: PublishKind; label: string; description: string; icon: LucideIcon }[] = [
  { kind: 'course', get label() { return t('Un cours'); }, get description() { return t('Leçon, synthèse, fiche de révision'); }, icon: BookOpen },
  { kind: 'exercise', get label() { return t('Un exercice'); }, get description() { return t('Un énoncé, avec sa correction'); }, icon: FileEdit },
  { kind: 'exam', get label() { return t('Un sujet'); }, get description() { return t('Devoir, interrogation, examen, concours'); }, icon: GraduationCap },
  { kind: 'book', get label() { return t('Un ouvrage'); }, get description() { return t('Livre, dictionnaire, mémoire, modèle'); }, icon: Library },
];

const sum = (stats: ContentStatsMap, key: 'viewsCount' | 'downloadCount' | 'likeCount') =>
  Object.values(stats).reduce((total, entry) => total + (entry[key] ?? 0), 0);

const dateOf = (doc: Course | Exercise) => new Date(doc.publishedAt || doc.createdAt || 0).getTime();

/** Studio — vue d'ensemble : chiffres clés, publication rapide, documents qui marchent. */
export function OverviewSection({
  userName,
  courses,
  exercises,
  courseStats,
  exerciseStats,
  onPublish,
}: OverviewSectionProps) {
  const totals = {
    documents: courses.length + exercises.length,
    views: sum(courseStats, 'viewsCount') + sum(exerciseStats, 'viewsCount'),
    downloads: sum(courseStats, 'downloadCount') + sum(exerciseStats, 'downloadCount'),
    likes: sum(courseStats, 'likeCount') + sum(exerciseStats, 'likeCount'),
  };

  // Les plus consultés d'abord ; à égalité (au début, tout est à zéro), les plus récents.
  const highlights = [
    ...courses.map((doc) => ({
      doc,
      href: coursePath(doc),
      stats: courseStats[doc.id],
      badge: isBook(doc) ? bookLabel(doc.book) : undefined,
    })),
    ...exercises.map((doc) => ({
      doc,
      href: exercisePath(doc),
      stats: exerciseStats[doc.id],
      badge: isExam(doc) ? examLabel(doc.exam) : undefined,
    })),
  ]
    .sort((a, b) => (b.stats?.viewsCount ?? 0) - (a.stats?.viewsCount ?? 0) || dateOf(b.doc) - dateOf(a.doc))
    .slice(0, 4);

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl md:text-[1.75rem]">{t('Bonjour')}{userName ? `, ${userName}` : ''}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {totals.documents > 0
            ? plural(totals.documents, 'Vous avez {{count}} document dans votre studio.', 'Vous avez {{count}} documents dans votre studio.')
            : t('Votre studio est prêt : il n\'attend que votre premier document.')}
        </p>
      </div>

      {/* Chiffres clés */}
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon={BookOpen} label={t('Documents')} value={totals.documents} />
        <StatTile icon={Eye} label={t('Consultations')} value={totals.views} />
        <StatTile icon={Download} label={t('Téléchargements')} value={totals.downloads} />
        <StatTile icon={Heart} label={t('Mentions j\'aime')} value={totals.likes} />
      </dl>

      {/* Publication rapide */}
      <section aria-labelledby="publier">
        <h3 id="publier" className="mb-3 text-base font-semibold">
          {t('Ajouter')}
        </h3>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_PUBLISH.map(({ kind, label, description, icon: Icon }) => (
            <li key={kind}>
              <button
                type="button"
                onClick={() => onPublish(kind)}
                className="group flex w-full items-center gap-4 rounded-xl border border-dashed border-border bg-card p-4 text-left transition-[border-color,box-shadow] duration-200 hover:border-primary/50 hover:shadow-warm-md"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{description}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Documents qui marchent */}
      <section aria-labelledby="plus-consultes">
        <h3 id="plus-consultes" className="mb-3 text-base font-semibold">
          {t('Vos documents les plus consultés')}
        </h3>

        {highlights.length === 0 ? (
          <EmptyState
            icon={FileEdit}
            title={t('Rien à afficher pour l\'instant')}
            description={t('Dès votre premier document publié, vous verrez ici ce qui intéresse le plus les visiteurs.')}
            action={
              <Button onClick={() => onPublish()} className="rounded-full">
                {t('Ajouter un document')}
              </Button>
            }
            className="bg-card"
          />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {highlights.map(({ doc, href, stats, badge }) => {
              const subject = getDiscipline(doc.discipline);
              return (
                <li key={doc.id}>
                  <Link
                    to={href}
                    className="group block overflow-hidden rounded-xl border border-border bg-card transition-[border-color,box-shadow] duration-200 hover:border-foreground/15 hover:shadow-warm-md"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-surface px-7 pt-5">
                      <DocumentThumb
                        title={doc.title}
                        discipline={doc.discipline}
                        fileType={doc.typeFile}
                        thumbnail={resolveThumbnail(doc)}
                        examLabel={badge}
                        className="rounded-t-[4px] border border-b-0 border-border shadow-warm transition-transform duration-300 ease-out group-hover:-translate-y-1"
                      />
                    </div>
                    <div className="border-t border-border p-4">
                      <p className="line-clamp-2 font-semibold leading-snug transition-colors group-hover:text-primary">
                        {doc.title}
                      </p>
                      <p className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <span className={cn('h-2 w-2 shrink-0 rounded-full', subject.solid)} aria-hidden />
                          <span className="truncate">{subject.label}</span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-numeric">
                          <Eye className="h-3.5 w-3.5" aria-hidden />
                          {formatCount(stats?.viewsCount)}
                        </span>
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

const StatTile = ({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) => (
  <div className="rounded-xl border border-border bg-card p-5">
    <dt className="flex items-center gap-2.5 text-sm text-muted-foreground">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-accent-foreground">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      {label}
    </dt>
    <dd className="mt-3 text-3xl font-bold font-numeric">{formatCount(value)}</dd>
  </div>
);
