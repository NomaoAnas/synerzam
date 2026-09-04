import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/store/authStore';
import { DISCIPLINES, formatCount } from '@/lib/content';
import { cn } from '@/lib/utils';

export interface HeroStats {
  documents: number;
  contributors: number;
}

const QUICK_DISCIPLINES = DISCIPLINES.filter((d) => d.value !== 'autre').slice(0, 6);

export const HeroSection = ({ stats }: { stats?: HeroStats }) => {
  const [term, setTerm] = useState('');
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const query = term.trim();
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/courses');
  };

  return (
    <section className="border-b border-border bg-surface">
      <div className="page-container py-14 md:py-20">
        <div className="max-w-3xl">
          <h1>
            Révisez avec les fiches
            <br className="hidden sm:block" /> que d'autres ont{' '}
            <span className="marker">déjà faites</span>.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Cours, exercices et corrigés déposés par des élèves et des enseignants. Trouvez ce qu'il
            vous faut, téléchargez-le, et ajoutez le vôtre.
          </p>

          {/* La recherche est le geste principal : elle est grande et au premier plan */}
          <form onSubmit={submit} className="mt-9 max-w-xl" role="search">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-[1.15rem] w-[1.15rem] -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  type="search"
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="Suites numériques, cinématique, conjugaison…"
                  aria-label="Rechercher un document"
                  className="h-14 border-2 bg-card pl-12 text-base"
                />
              </div>
              <Button type="submit" size="lg" className="h-14 shrink-0 px-8 text-base">
                Chercher
              </Button>
            </div>
          </form>

          {/* Accès direct : chaque matière porte sa couleur */}
          <nav className="mt-6 flex flex-wrap gap-2" aria-label="Disciplines">
            {QUICK_DISCIPLINES.map(({ value, label, icon: Icon, solid }) => (
              <Link
                key={value}
                to={`/courses?discipline=${value}`}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-primary-foreground',
                  'transition-transform duration-150 hover:-translate-y-0.5',
                  solid,
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </Link>
            ))}
          </nav>

          {!isAuthenticated && (
            <p className="mt-8 text-sm text-muted-foreground">
              Vous avez des documents à partager ?{' '}
              <Link
                to="/register"
                className="group inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                Créez un compte gratuit
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* Chiffres : trois nombres, en gros, sur une seule ligne réglée */}
      {stats && stats.documents > 0 && (
        <div className="border-t border-border bg-card">
          <dl className="page-container grid grid-cols-3 divide-x divide-border">
            <Figure value={formatCount(stats.documents)} label="documents" />
            <Figure value={String(DISCIPLINES.length)} label="matières" />
            <Figure value={formatCount(stats.contributors)} label="membres" />
          </dl>
        </div>
      )}
    </section>
  );
};

const Figure = ({ value, label }: { value: string; label: string }) => (
  <div className="px-2 py-5 text-center first:pl-0 last:pr-0">
    <dd className="font-display text-2xl font-bold font-numeric md:text-3xl">{value}</dd>
    <dt className="mt-0.5 text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
  </div>
);

export default HeroSection;
