import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Upload } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { DISCIPLINES } from '@/lib/content';
import { KINDS, libraryPath, type DocumentKind } from '@/lib/library';
import { isBook } from '@/lib/books';
import { isExam } from '@/lib/exams';
import type { Course, Exercise } from '@/types';
import { cn } from '@/lib/utils';

interface HeroSectionProps {
  /** Cours et ouvrages publics : comptent dans les matières et les familles. */
  courses?: Course[];
  /** Exercices et sujets publics. */
  exercises?: Exercise[];
  /** Vrai tant que le fonds n'a pas encore été chargé. */
  loading?: boolean;
}

/**
 * Haut de l'accueil, pensé comme celui d'une plateforme de documents :
 * la recherche d'abord (c'est ce que les visiteurs viennent faire), une
 * promesse qui dit ce qu'on trouve ici, puis des portes d'entrée concrètes
 * — matières et familles de documents — plutôt qu'une illustration.
 */
export const HeroSection = ({ courses = [], exercises = [], loading = false }: HeroSectionProps) => {
  const [term, setTerm] = useState('');
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(libraryPath({ search: term.trim() }));
  };

  // Les cinq matières les mieux fournies, cours et exercices compris.
  const disciplines = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { discipline } of [...courses, ...exercises]) counts.set(discipline, (counts.get(discipline) ?? 0) + 1);
    return DISCIPLINES.filter((d) => d.value !== 'autre')
      .map((d) => ({ ...d, count: counts.get(d.value) ?? 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [courses, exercises]);

  // Nombre réel de documents par famille : rien d'inventé.
  const kindCounts = useMemo(() => {
    const counts: Record<DocumentKind, number> = { course: 0, exercise: 0, exam: 0, book: 0 };
    for (const course of courses) counts[isBook(course) ? 'book' : 'course'] += 1;
    for (const exercise of exercises) counts[isExam(exercise) ? 'exam' : 'exercise'] += 1;
    return counts;
  }, [courses, exercises]);

  return (
    <section className="relative isolate overflow-hidden border-b border-border bg-surface">
      {/* Trame de papier très discrète, pour rappeler la page sans la dessiner. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(hsl(var(--border))_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />

      <div className="page-container flex flex-col items-center py-14 text-center md:py-20">
        <h1 className="max-w-3xl animate-fade-in text-[2.2rem] font-bold leading-[1.08] tracking-tight md:text-[3.25rem]">
          Cours, exercices et sujets d’examen, <span className="text-primary">partagés par des étudiants</span>
        </h1>

        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Trouvez le document qu’il vous faut, lisez-le en ligne, et déposez les vôtres pour aider les suivants.
        </p>

        <form onSubmit={submit} className="mt-8 w-full max-w-2xl" role="search">
          <div className="group/search flex items-center rounded-full border-2 border-border bg-card p-1.5 shadow-warm-md transition-colors duration-300 focus-within:border-primary">
            <Search
              className="ml-4 h-5 w-5 shrink-0 text-muted-foreground transition-colors group-focus-within/search:text-primary"
              aria-hidden
            />
            <input
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Un chapitre, un sujet de bac, une matière, un auteur…"
              aria-label="Chercher un document"
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base outline-none placeholder:text-muted-foreground md:text-lg"
            />
            <button
              type="submit"
              aria-label="Rechercher"
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground transition-[filter,transform] duration-200 hover:brightness-110 active:scale-95"
            >
              <Search className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Rechercher</span>
            </button>
          </div>
        </form>

        {/* Matières les mieux fournies, en raccourcis */}
        <nav
          className="mt-5 flex max-w-full flex-wrap items-center justify-center gap-2"
          aria-label="Matières populaires"
        >
          <span className="text-sm text-muted-foreground">Populaires :</span>
          {disciplines.map(({ value, label, solid }) => (
            <Link
              key={value}
              to={libraryPath({ disciplines: [value] })}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-sm font-medium transition-[border-color,box-shadow] duration-200 hover:border-foreground/25 hover:shadow-warm-md"
            >
              <span aria-hidden className={cn('h-2 w-2 rounded-full', solid)} />
              {label}
            </Link>
          ))}
        </nav>

        {/* Familles de documents : les quatre portes de la bibliothèque */}
        <ul className="mt-10 grid w-full max-w-3xl grid-cols-2 gap-3 md:grid-cols-4" aria-label="Parcourir par type">
          {KINDS.map(({ value, plural, icon: Icon }) => {
            const count = kindCounts[value];
            return (
              <li key={value}>
                <Link
                  to={libraryPath({ kinds: [value] })}
                  className="group flex h-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-warm-md"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/[0.08] text-primary">
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold leading-tight">{plural}</span>
                    <span className="block text-xs text-muted-foreground">
                      {loading ? '…' : count > 0 ? `${count} document${count > 1 ? 's' : ''}` : 'Parcourir'}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <Link
          to={isAuthenticated ? '/studio?action=publish' : '/register'}
          className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold text-foreground underline-offset-4 hover:underline"
        >
          <Upload className="h-4 w-4" aria-hidden />
          {isAuthenticated ? 'Publier un document' : 'Vous avez des cours à partager ? Créez un compte gratuit'}
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
};

export default HeroSection;
