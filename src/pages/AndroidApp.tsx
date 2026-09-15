import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, RefreshCw, ShieldCheck, Smartphone, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/components/common/BrandMark';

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
  size ? `${(size / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo` : null;

const STEPS = [
  {
    title: 'Téléchargez le fichier',
    text: 'Le bouton récupère l’application, un fichier .apk, sur votre téléphone.',
  },
  {
    title: 'Autorisez l’installation',
    text: 'Android demande d’autoriser les applications de source inconnue pour votre navigateur ou votre gestionnaire de fichiers : acceptez.',
  },
  {
    title: 'Passez l’avertissement',
    text: 'L’application n’est pas encore sur le Play Store. Si Play Protect s’inquiète, touchez « Plus de détails », puis « Installer quand même ».',
  },
  {
    title: 'Ouvrez SynerZam',
    text: 'Connectez-vous avec votre compte du site : vous retrouvez vos documents et votre bibliothèque personnelle.',
  },
];

/**
 * Application Android : le lien de téléchargement, toujours le même. La
 * version, sa date et la taille des fichiers viennent de la fiche publiée
 * avec les APK, si bien qu'une nouvelle version n'oblige pas à redéployer
 * le site.
 */
const AndroidApp = () => {
  const [manifest, setManifest] = useState<Manifest | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(MANIFEST_URL, { cache: 'no-store', signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then(setManifest)
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const recent = manifest?.files?.recent;
  const legacy = manifest?.files?.legacy;
  const date = manifest?.date
    ? new Date(manifest.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="page-container py-10 md:py-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="min-w-0">
          <span className="eyebrow">Application Android</span>
          <h1 className="mt-2">SynerZam dans votre poche</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Toute la bibliothèque — cours, exercices corrigés, sujets et ouvrages — sur votre téléphone, avec votre
            compte et votre bibliothèque personnelle.
          </p>

          <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-warm">
            <div className="flex items-center gap-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-border bg-background">
                <BrandMark className="h-12 w-12" />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold">SynerZam</p>
                <p className="text-sm text-muted-foreground">
                  {manifest ? `Version ${manifest.version}${date ? ` · ${date}` : ''}` : 'Pour téléphones Android'}
                </p>
              </div>
            </div>

            <Button asChild size="lg" className="mt-6 w-full rounded-full sm:w-auto">
              <a href={recent?.url ?? `${DOWNLOADS}/synerzam.apk`}>
                <Download className="h-5 w-5" aria-hidden />
                Télécharger l’application
                {megabytes(recent?.size) && (
                  <span className="font-numeric text-primary-foreground/75">· {megabytes(recent?.size)}</span>
                )}
              </a>
            </Button>
            <p className="mt-3 text-sm text-muted-foreground">
              Téléphone ancien ou d’entrée de gamme, et l’installation échoue ?{' '}
              <a href={legacy?.url ?? `${DOWNLOADS}/synerzam-anciens.apk`} className="link-underline font-medium text-foreground">
                Prenez la version compatible{megabytes(legacy?.size) ? ` (${megabytes(legacy?.size)})` : ''}
              </a>
              .
            </p>

            {manifest?.notes && (
              <p className="mt-5 rounded-lg bg-surface p-3 text-sm">
                <span className="font-semibold">Nouveautés : </span>
                {manifest.notes}
              </p>
            )}
          </div>

          <section className="mt-12" aria-labelledby="installer">
            <h2 id="installer" className="text-lg md:text-xl">
              Installer en quatre étapes
            </h2>
            <ol className="mt-5 grid gap-4 sm:grid-cols-2">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4 rounded-xl border border-border bg-card p-5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent font-numeric text-sm font-semibold text-accent-foreground">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block font-semibold">{step.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-4">
          <Info icon={RefreshCw} title="Mises à jour">
            L’application vous prévient quand une nouvelle version sort. Revenez ici, téléchargez-la et installez-la
            par-dessus : votre compte et vos documents sont conservés.
          </Info>
          <Info icon={ShieldCheck} title="Vous aviez une version de test ?">
            Si vous avez installé SynerZam avant le 15 septembre 2026, désinstallez-la une fois avant d’installer
            celle-ci. Les suivantes s’installeront par-dessus.
          </Info>
          <Info icon={Smartphone} title="Sur iPhone">
            L’application n’existe pas encore pour iPhone :{' '}
            <Link to="/" className="link-underline font-medium text-foreground">
              le site
            </Link>{' '}
            fonctionne très bien dans Safari.
          </Info>
        </aside>
      </div>
    </div>
  );
};

const Info = ({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) => (
  <div className="rounded-xl border border-border bg-card p-5">
    <p className="flex items-center gap-2 font-semibold">
      <Icon className="h-4 w-4 text-primary" aria-hidden />
      {title}
    </p>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p>
  </div>
);

export default AndroidApp;
