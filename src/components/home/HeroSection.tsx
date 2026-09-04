import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/store/authStore';
import { DISCIPLINES, formatCount } from '@/lib/content';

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
      <div className="page-container py-16 md:py-24">
        <div className="max-w-3xl">
          <div className="mb-5 flex items-center gap-3">
            <span className="rule-accent" aria-hidden />
            <span className="eyebrow">Bibliothèque partagée</span>
          </div>

          <h1 className="max-w-2xl">
            Le savoir circule mieux
            <br className="hidden sm:block" /> quand on le{' '}
            <span className="text-primary">partage</span>.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Cours, exercices et corrigés déposés par des enseignants et des élèves. Cherchez ce dont vous
            avez besoin, téléchargez-le, et ajoutez le vôtre.
          </p>

          {/* La recherche est l'entrée principale du site */}
          <form onSubmit={submit} className="mt-8 max-w-xl" role="search">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  type="search"
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="Suites numériques, cinématique, conjugaison…"
                  aria-label="Rechercher un document"
                  className="h-12 bg-background pl-10 text-base"
                />
              </div>
              <Button type="submit" size="lg" className="h-12 shrink-0 px-6">
                Rechercher
              </Button>
            </div>
          </form>

          {/* Accès direct aux disciplines : des mots, pas des pastilles à emoji */}
          <nav className="mt-6 flex flex-wrap items-center gap-x-1 gap-y-2 text-sm" aria-label="Disciplines">
            <span className="mr-1 text-muted-foreground">Parcourir&nbsp;:</span>
            {QUICK_DISCIPLINES.map(({ value, label }, index) => (
              <span key={value} className="flex items-center">
                <Link
                  to={`/courses?discipline=${value}`}
                  className="rounded px-1.5 py-0.5 font-medium text-foreground underline decoration-border decoration-1 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
                >
                  {label}
                </Link>
                {index < QUICK_DISCIPLINES.length - 1 && (
                  <span className="text-border" aria-hidden>
                    ·
                  </span>
                )}
              </span>
            ))}
          </nav>

          {!isAuthenticated && (
            <p className="mt-8 text-sm text-muted-foreground">
              Vous avez des documents à partager ?{' '}
              <Link to="/register" className="group inline-flex items-center gap-1 font-medium text-primary hover:underline">
                Créez un compte gratuit
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* Bandeau de chiffres : une ligne réglée, pas quatre cartes */}
      {stats && stats.documents > 0 && (
        <div className="border-t border-border">
          <dl className="page-container flex flex-wrap items-center gap-x-8 gap-y-2 py-4 text-sm">
            <div className="flex items-baseline gap-2">
              <dt className="sr-only">Documents disponibles</dt>
              <dd className="font-display text-lg font-semibold text-foreground font-numeric">
                {formatCount(stats.documents)}
              </dd>
              <span className="text-muted-foreground">documents</span>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="sr-only">Disciplines couvertes</dt>
              <dd className="font-display text-lg font-semibold text-foreground font-numeric">
                {DISCIPLINES.length}
              </dd>
              <span className="text-muted-foreground">disciplines</span>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="sr-only">Membres contributeurs</dt>
              <dd className="font-display text-lg font-semibold text-foreground font-numeric">
                {formatCount(stats.contributors)}
              </dd>
              <span className="text-muted-foreground">membres</span>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
};

export default HeroSection;
