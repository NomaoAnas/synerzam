import { Link } from 'react-router-dom';
import { BookOpen, Download, Eye, FileEdit, Heart, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/EmptyState';
import { formatCount, formatDate, getDiscipline } from '@/lib/content';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import type { Course, Exercise } from '@/types';
import { cn } from '@/lib/utils';

interface OverviewSectionProps {
  userName?: string;
  courses: Course[];
  exercises: Exercise[];
  courseStats: ContentStatsMap;
  exerciseStats: ContentStatsMap;
  onPublish: () => void;
}

const sum = (stats: ContentStatsMap, key: 'viewsCount' | 'downloadCount' | 'likeCount') =>
  Object.values(stats).reduce((total, entry) => total + (entry[key] ?? 0), 0);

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

  // Les documents les plus consultés, cours et exercices confondus
  const ranked = [
    ...courses.map((course) => ({ item: course, href: `/courses/${course.id}`, stats: courseStats[course.id] })),
    ...exercises.map((exercise) => ({
      item: exercise,
      href: `/exercises/${exercise.id}`,
      stats: exerciseStats[exercise.id],
    })),
  ]
    .sort((a, b) => (b.stats?.viewsCount ?? 0) - (a.stats?.viewsCount ?? 0))
    .slice(0, 5);

  return (
    <section className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl">Bonjour{userName ? `, ${userName}` : ''}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {totals.documents > 0
              ? `Vous partagez ${totals.documents} ${totals.documents > 1 ? 'documents' : 'document'}.`
              : "Votre espace est prêt : il n'attend que votre premier document."}
          </p>
        </div>
        <Button onClick={onPublish}>
          <Plus className="h-4 w-4" aria-hidden />
          Publier
        </Button>
      </div>

      {/* Chiffres clés : quatre nombres, pas de graphique décoratif */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
        <Figure icon={BookOpen} label="Documents" value={totals.documents} />
        <Figure icon={Eye} label="Consultations" value={totals.views} />
        <Figure icon={Download} label="Téléchargements" value={totals.downloads} />
        <Figure icon={Heart} label="Mentions j'aime" value={totals.likes} />
      </dl>

      <div>
        <h2 className="mb-4 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Vos documents les plus consultés
        </h2>

        {ranked.length === 0 ? (
          <EmptyState
            icon={FileEdit}
            title="Rien à afficher pour l'instant"
            description="Dès votre premier document publié, vous verrez ici ce qui intéresse le plus les visiteurs."
            action={<Button onClick={onPublish}>Publier un document</Button>}
          />
        ) : (
          <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border">
            {ranked.map(({ item, href, stats }, index) => {
              const subject = getDiscipline(item.discipline);
              return (
                <li key={item.id} className="flex items-center gap-4 bg-card px-5 py-3.5">
                  <span className="w-5 shrink-0 font-display text-lg text-muted-foreground font-numeric">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link to={href} className="block truncate font-medium transition-colors hover:text-primary">
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <span className={cn('font-medium', subject.text)}>{subject.label}</span>
                      <span aria-hidden> · </span>
                      {formatDate(item.publishedAt || item.createdAt)}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground font-numeric">
                    <Eye className="h-4 w-4" aria-hidden />
                    {formatCount(stats?.viewsCount)}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

const Figure = ({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Eye;
  label: string;
  value: number;
}) => (
  <div className="bg-card p-5">
    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
      <Icon className="h-4 w-4" aria-hidden />
      {label}
    </dt>
    <dd className="mt-2 font-display text-3xl font-semibold font-numeric">{formatCount(value)}</dd>
  </div>
);
