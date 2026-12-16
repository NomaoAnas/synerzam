import { Link } from 'react-router-dom';
import { ArrowLeft, Settings as SettingsIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { STUDIO_SECTIONS, type StudioSection } from './sections';
import { cn } from '@/lib/utils';
import { BrandMark } from '@/components/common/BrandMark';

import { t } from '@/i18n';
interface StudioSidebarProps {
  current: StudioSection;
  /** Nombre de documents par section ; absent pour la vue d'ensemble. */
  counts: Partial<Record<StudioSection, number>>;
  onChange: (section: StudioSection) => void;
  /** Tiroir ouvert, sur petit écran. */
  open: boolean;
  onClose: () => void;
}

/**
 * Menu latéral du studio : fixe sur grand écran, en tiroir sur mobile.
 * Le studio est un espace de travail à part — la sortie vers le site public
 * est explicite, en bas du menu.
 */
export const StudioSidebar = ({ current, counts, onChange, open, onClose }: StudioSidebarProps) => (
  <>
    {open && <div className="fixed inset-0 z-40 bg-foreground/25 lg:hidden" onClick={onClose} aria-hidden />}

    <aside
      aria-label={t('Navigation du studio')}
      className={cn(
        'fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-border bg-card transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
    >
      <div className="flex h-16 items-center justify-between gap-2 px-5">
        <Link to="/studio" onClick={onClose} className="flex items-center gap-2" aria-label={t('SynerZam Studio')}>
          <BrandMark className="h-8 w-8" />
          <span className="font-bold tracking-tight">{t('SynerZam')}</span>
          <span className="rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
            {t('Studio')}
          </span>
        </Link>
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onClose} aria-label={t('Fermer le menu')}>
          <X className="h-4 w-4" aria-hidden />
        </Button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label={t('Sections du studio')}>
        {STUDIO_SECTIONS.map(({ id, label, icon: Icon }) => {
          const active = current === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onChange(id);
                onClose();
              }}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                active ? 'bg-accent font-semibold text-accent-foreground' : 'text-foreground/80 hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-[1.15rem] w-[1.15rem] shrink-0" aria-hidden />
              <span className="flex-1 text-left">{label}</span>
              {counts[id] !== undefined && (
                <span className="font-numeric text-xs text-muted-foreground">{counts[id]}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-border px-3 py-4 text-sm">
        <Link
          to="/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
        >
          <SettingsIcon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
          {t('Paramètres')}
        </Link>
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-[1.15rem] w-[1.15rem]" aria-hidden />
          {t('Retour au site')}
        </Link>
      </div>
    </aside>
  </>
);
