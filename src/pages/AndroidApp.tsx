import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookLock,
  BookOpen,
  Download,
  FileEdit,
  GraduationCap,
  Home,
  Library,
  RefreshCw,
  Search,
  Smartphone,
  User,
  type LucideIcon,
} from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';
import { cn } from '@/lib/utils';

/**
 * Publiés par scripts/publier-android.ps1 : la fiche de version sur Firebase
 * Hosting, les APK dans les versions du dépôt public synerzam-android. Le lien
 * « latest » mène toujours à la dernière version.
 */
const MANIFEST_URL = 'https://synerzam.web.app/version.json';
const DOWNLOADS = 'https://github.com/BosseKing/synerzam-android/releases/latest/download';

interface ApkFile {
  name: string;
  size: number;
  url?: string;
}

interface Manifest {
  version: string;
  build: number;
  date?: string;
  notes?: string;
  files?: { recent?: ApkFile; legacy?: ApkFile };
}

const megabytes = (size?: number) =>
  size ? `${(size / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo` : undefined;

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: BookOpen,
    title: 'Toute la bibliothèque',
    text: 'Cours, exercices corrigés, sujets de bac et ouvrages, rangés par matière et par épreuve.',
  },
  {
    icon: Search,
    title: 'Trouvé en quelques secondes',
    text: 'Recherche par titre, auteur ou mot-clé, filtres par matière, par épreuve et par année.',
  },
  {
    icon: BookLock,
    title: 'Partagé comme vous voulez',
    text: 'Chaque document se publie dans la bibliothèque, ou se réserve à ceux qui ont le code d’accès.',
  },
  {
    icon: RefreshCw,
    title: 'Toujours à jour',
    text: 'L’application vous prévient quand une nouvelle version sort : un bouton, et c’est installé.',
  },
];

const STEPS = [
  { title: 'Téléchargez', text: 'Touchez « Télécharger pour Android » : le fichier arrive sur votre téléphone.' },
  { title: 'Autorisez', text: 'Android demande d’autoriser l’installation depuis votre navigateur : acceptez.' },
  { title: 'Installez', text: 'Si Play Protect s’inquiète, touchez « Plus de détails », puis « Installer quand même ».' },
  { title: 'Connectez-vous', text: 'Avec votre compte du site : vos documents et votre bibliothèque vous attendent.' },
];

/** Aperçu dessiné de l'accueil de l'application. */
const MOCK_DOCUMENTS = [
  { title: 'Les fonctions dérivées', discipline: 'mathematique' },
  { title: 'Bac 2024 — Physique', discipline: 'physique' },
  { title: 'La cellule vivante', discipline: 'biologie' },
];

const MOCK_KINDS: { icon: LucideIcon; label: string; highlight?: boolean }[] = [
  { icon: BookOpen, label: 'Cours' },
  { icon: FileEdit, label: 'Exercices' },
  { icon: GraduationCap, label: 'Sujets', highlight: true },
  { icon: Library, label: 'Ouvrages' },
];

/** La fiche de la dernière version : numéro, date, taille des fichiers. */
const useManifest = () => {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(MANIFEST_URL, { cache: 'no-store', signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then(setManifest)
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  return manifest;
};

/**
 * Télécharger SynerZam pour Android.
 *
 * Présentée comme le site d'une application, à part : sa propre en-tête, sans
 * la barre ni les rubriques du site (voir Layout). Le lien reste le même d'une
 * version à l'autre ; la version, sa date et la taille des fichiers viennent de
 * la fiche publiée avec les APK.
 */
const AndroidApp = () => {
  const manifest = useManifest();

  useEffect(() => {
    const previous = document.title;
    document.title = 'Télécharger SynerZam pour Android';
    return () => {
      document.title = previous;
    };
  }, []);

  const recent = manifest?.files?.recent;
  const legacy = manifest?.files?.legacy;
  const recentUrl = recent?.url ?? `${DOWNLOADS}/synerzam.apk`;
  const legacyUrl = legacy?.url ?? `${DOWNLOADS}/synerzam-anciens.apk`;
  const date = manifest?.date
    ? new Date(manifest.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  const questions: { question: string; answer: ReactNode }[] = [
    {
      question: 'Pourquoi l’application n’est-elle pas sur le Play Store ?',
      answer: 'Elle y arrivera. En attendant, elle se télécharge ici, directement et gratuitement.',
    },
    {
      question: 'Comment recevoir les mises à jour ?',
      answer:
        'L’application vous prévient quand une nouvelle version sort. Téléchargez-la depuis cette page et installez-la par-dessus : votre compte et vos documents sont conservés.',
    },
    {
      question: 'L’installation échoue sur mon téléphone',
      answer: (
        <>
          Sur certains téléphones anciens ou d’entrée de gamme, prenez la{' '}
          <a href={legacyUrl} className="link-underline font-medium text-foreground">
            version pour anciens téléphones
          </a>
          {megabytes(legacy?.size) ? ` (${megabytes(legacy?.size)})` : ''}.
        </>
      ),
    },
    {
      question: 'J’avais installé une version de test',
      answer:
        'Si vous avez installé SynerZam avant le 15 septembre 2026, désinstallez-la une fois avant d’installer celle-ci. Les suivantes s’installeront par-dessus.',
    },
    {
      question: 'Et sur iPhone ?',
      answer: (
        <>
          L’application n’existe pas encore pour iPhone, mais{' '}
          <Link to="/" className="link-underline font-medium text-foreground">
            le site
          </Link>{' '}
          fonctionne très bien dans Safari.
        </>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="page-container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2" aria-label="SynerZam, aller sur le site">
          <BrandMark className="h-9 w-9" />
          <span className="font-display text-lg font-semibold tracking-tight">SynerZam</span>
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          Aller sur le site
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </header>

      <main>
        {/* Présentation */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-48 -top-48 h-[38rem] w-[38rem] rounded-full bg-primary/10 blur-3xl"
          />
          <div className="page-container relative grid items-center gap-14 py-12 md:py-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:py-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                {manifest ? `Version ${manifest.version} disponible` : 'Application Android'}
              </span>
              <h1 className="mt-5 text-[2.5rem] leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                La bibliothèque SynerZam, dans votre poche.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Cours, exercices corrigés, sujets de bac et ouvrages : tout le fonds partagé par les enseignants et
                les élèves, sur votre téléphone, avec votre compte.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <DownloadButton href={recentUrl} size={megabytes(recent?.size)} />
                <a
                  href={legacyUrl}
                  className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-border px-6 text-sm font-semibold transition-colors hover:bg-muted"
                >
                  <Smartphone className="h-4 w-4" aria-hidden />
                  Ancien téléphone
                </a>
              </div>
              <p className="mt-5 text-sm text-muted-foreground">
                Gratuit · Sans publicité · Android{date ? ` · Mise à jour du ${date}` : ''}
              </p>
              {manifest?.notes && (
                <p className="mt-6 max-w-xl border-l-2 border-primary pl-4 text-sm leading-relaxed">
                  <span className="font-semibold">Nouveautés — </span>
                  {manifest.notes}
                </p>
              )}
            </div>

            <PhoneMockup />
          </div>
        </section>

        {/* Ce qu'on y trouve */}
        <section className="border-y border-border bg-surface py-16 md:py-20" aria-labelledby="fonctions">
          <div className="page-container">
            <h2 id="fonctions" className="max-w-xl text-2xl md:text-3xl">
              Tout ce qu’il faut pour réviser, au même endroit
            </h2>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="rounded-2xl border border-border bg-card p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-base font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Installation */}
        <section className="py-16 md:py-20" aria-labelledby="installer">
          <div className="page-container">
            <h2 id="installer" className="text-2xl md:text-3xl">
              Installer en quatre étapes
            </h2>
            <p className="mt-2 text-muted-foreground">
              Une minute, une seule fois. Les mises à jour s’installent ensuite par-dessus.
            </p>
            <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className="font-numeric text-5xl font-bold text-primary/30">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Questions */}
        <section className="pb-16 md:pb-20" aria-labelledby="questions">
          <div className="page-container grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16">
            <h2 id="questions" className="text-2xl md:text-3xl">
              Questions fréquentes
            </h2>
            <dl className="divide-y divide-border border-y border-border">
              {questions.map(({ question, answer }) => (
                <div key={question} className="py-5">
                  <dt className="font-semibold">{question}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Dernier appel */}
        <section className="page-container pb-16 md:pb-24">
          <div className="flex flex-col items-start gap-6 rounded-3xl bg-ink px-7 py-10 text-ink-foreground md:flex-row md:items-center md:justify-between md:px-12 md:py-14">
            <div>
              <h2 className="text-2xl text-ink-foreground md:text-3xl">Prêt à réviser autrement ?</h2>
              <p className="mt-2 text-ink-foreground/70">Téléchargez SynerZam, connectez-vous, et c’est parti.</p>
            </div>
            <DownloadButton href={recentUrl} size={megabytes(recent?.size)} inverted />
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="page-container flex flex-col gap-3 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SynerZam</p>
          <nav aria-label="Liens" className="flex gap-5">
            <Link to="/" className="transition-colors hover:text-foreground">
              Le site
            </Link>
            <Link to="/privacy" className="transition-colors hover:text-foreground">
              Confidentialité
            </Link>
            <Link to="/contact" className="transition-colors hover:text-foreground">
              Contact
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

const DownloadButton = ({ href, size, inverted = false }: { href: string; size?: string; inverted?: boolean }) => (
  <a
    href={href}
    className={cn(
      'inline-flex h-14 items-center justify-center gap-3 rounded-full px-7 text-base font-semibold shadow-warm-md transition-transform duration-200 hover:-translate-y-0.5',
      inverted ? 'bg-ink-foreground text-ink' : 'bg-primary text-primary-foreground',
    )}
  >
    <Download className="h-5 w-5" aria-hidden />
    Télécharger pour Android
    {size && (
      <span
        className={cn(
          'rounded-full px-2 py-0.5 font-numeric text-xs',
          inverted ? 'bg-ink/10' : 'bg-primary-foreground/15',
        )}
      >
        {size}
      </span>
    )}
  </a>
);

/** L'accueil de l'application, dessiné dans un téléphone. */
const PhoneMockup = () => (
  <div className="relative mx-auto w-[15.5rem] sm:w-[18rem]" aria-hidden>
    <div className="absolute -inset-8 rounded-[4rem] bg-primary/15 blur-2xl" />
    <div className="relative aspect-[9/19] rounded-[2.75rem] bg-ink p-2.5 shadow-warm-lg ring-1 ring-foreground/10">
      <div className="flex h-full flex-col overflow-hidden rounded-[2.2rem] bg-background">
        <div className="flex items-center justify-between px-6 pt-3 text-[10px] font-semibold">
          <span className="font-numeric">9:41</span>
          <span className="h-4 w-16 rounded-full bg-ink" />
          <span className="flex items-center gap-1">
            <span className="h-2 w-3 rounded-sm bg-foreground/70" />
            <span className="h-2 w-2 rounded-full bg-foreground/70" />
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-4 pt-4">
          <BrandMark className="h-5 w-5" />
          <span className="text-xs font-semibold">SynerZam</span>
          <span className="ml-auto h-5 w-5 rounded-full bg-accent" />
        </div>

        <div className="px-4 pt-3">
          <p className="text-[9px] text-muted-foreground">Bonsoir Awa</p>
          <p className="mt-0.5 text-sm font-bold leading-tight">Prêt à réviser ?</p>
          <div className="mt-2.5 flex h-7 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-[9px] text-muted-foreground">
            <Search className="h-3 w-3" />
            Rechercher un document…
          </div>
        </div>

        <p className="px-4 pt-4 text-[10px] font-semibold">Nouveautés</p>
        <div className="flex gap-2 overflow-hidden px-4 pt-2">
          {MOCK_DOCUMENTS.map(({ title, discipline }) => (
            <div key={title} className="w-[4.5rem] shrink-0">
              <div
                className="aspect-[3/4] rounded-[4px] border border-border p-1.5 shadow-warm"
                style={{ backgroundColor: 'hsl(var(--paper))' }}
              >
                <div className="h-1.5 w-8 rounded-full" style={{ backgroundColor: `hsl(var(--d-${discipline}))` }} />
                <div className="mt-1.5 space-y-1">
                  {[100, 84, 92, 68, 88, 56].map((width, index) => (
                    <div
                      key={index}
                      className="h-[3px] rounded-full"
                      style={{ width: `${width}%`, backgroundColor: 'hsl(var(--paper-line))' }}
                    />
                  ))}
                </div>
              </div>
              <p className="mt-1 line-clamp-2 text-[8px] font-semibold leading-tight">{title}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5 px-4 pt-4">
          {MOCK_KINDS.map(({ icon: Icon, label, highlight }) => (
            <div key={label} className={cn('rounded-xl p-2', highlight ? 'bg-accent' : 'bg-surface')}>
              <Icon className={cn('h-3.5 w-3.5', highlight ? 'text-accent-foreground' : 'text-foreground')} />
              <p className="mt-1.5 text-[9px] font-semibold">{label}</p>
            </div>
          ))}
        </div>

        <div className="mt-auto flex justify-around border-t border-border px-3 py-2.5 text-muted-foreground">
          <Home className="h-4 w-4 text-primary" />
          <Library className="h-4 w-4" />
          <Search className="h-4 w-4" />
          <FileEdit className="h-4 w-4" />
          <User className="h-4 w-4" />
        </div>
      </div>
    </div>
  </div>
);

export default AndroidApp;
