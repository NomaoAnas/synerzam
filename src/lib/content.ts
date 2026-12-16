import {
  FileText, Video, Image as ImageIcon, Music, Link2, File,
  Sigma, Atom, FlaskConical, Leaf, Landmark, Globe2,
  BookOpen, Languages, BrainCircuit, Terminal, Shapes,
  type LucideIcon,
} from 'lucide-react';
import type { Discipline, FileType } from '@/types';

import { locale, t } from '@/i18n';
/* ------------------------------------------------------------------
   Disciplines
   Les classes Tailwind sont écrites en toutes lettres : le compilateur
   ne sait pas résoudre les noms construits dynamiquement.
   ------------------------------------------------------------------ */

export interface DisciplineMeta {
  value: Discipline;
  label: string;
  icon: LucideIcon;
  /** Texte à la couleur de la discipline */
  text: string;
  /** Aplat léger + texte (badges, pastilles) */
  soft: string;
  /** Fond plein (couvertures) */
  solid: string;
  /** Bordure teintée */
  ring: string;
}

export const DISCIPLINES: DisciplineMeta[] = [
  { value: 'mathematique', get label() { return t('Mathématiques'); }, icon: Sigma,
    text: 'text-discipline-mathematique', soft: 'bg-discipline-mathematique/10 text-discipline-mathematique', solid: 'bg-discipline-mathematique', ring: 'border-discipline-mathematique/30' },
  { value: 'physique', get label() { return t('Physique'); }, icon: Atom,
    text: 'text-discipline-physique', soft: 'bg-discipline-physique/10 text-discipline-physique', solid: 'bg-discipline-physique', ring: 'border-discipline-physique/30' },
  { value: 'chimie', get label() { return t('Chimie'); }, icon: FlaskConical,
    text: 'text-discipline-chimie', soft: 'bg-discipline-chimie/10 text-discipline-chimie', solid: 'bg-discipline-chimie', ring: 'border-discipline-chimie/30' },
  { value: 'biologie', get label() { return t('Biologie'); }, icon: Leaf,
    text: 'text-discipline-biologie', soft: 'bg-discipline-biologie/10 text-discipline-biologie', solid: 'bg-discipline-biologie', ring: 'border-discipline-biologie/30' },
  { value: 'histoire', get label() { return t('Histoire'); }, icon: Landmark,
    text: 'text-discipline-histoire', soft: 'bg-discipline-histoire/10 text-discipline-histoire', solid: 'bg-discipline-histoire', ring: 'border-discipline-histoire/30' },
  { value: 'geographie', get label() { return t('Géographie'); }, icon: Globe2,
    text: 'text-discipline-geographie', soft: 'bg-discipline-geographie/10 text-discipline-geographie', solid: 'bg-discipline-geographie', ring: 'border-discipline-geographie/30' },
  { value: 'francais', get label() { return t('Français'); }, icon: BookOpen,
    text: 'text-discipline-francais', soft: 'bg-discipline-francais/10 text-discipline-francais', solid: 'bg-discipline-francais', ring: 'border-discipline-francais/30' },
  { value: 'anglais', get label() { return t('Anglais'); }, icon: Languages,
    text: 'text-discipline-anglais', soft: 'bg-discipline-anglais/10 text-discipline-anglais', solid: 'bg-discipline-anglais', ring: 'border-discipline-anglais/30' },
  { value: 'philosophie', get label() { return t('Philosophie'); }, icon: BrainCircuit,
    text: 'text-discipline-philosophie', soft: 'bg-discipline-philosophie/10 text-discipline-philosophie', solid: 'bg-discipline-philosophie', ring: 'border-discipline-philosophie/30' },
  { value: 'informatique', get label() { return t('Informatique'); }, icon: Terminal,
    text: 'text-discipline-informatique', soft: 'bg-discipline-informatique/10 text-discipline-informatique', solid: 'bg-discipline-informatique', ring: 'border-discipline-informatique/30' },
  { value: 'autre', get label() { return t('Autre'); }, icon: Shapes,
    text: 'text-discipline-autre', soft: 'bg-discipline-autre/10 text-discipline-autre', solid: 'bg-discipline-autre', ring: 'border-discipline-autre/30' },
];

const DISCIPLINE_BY_VALUE = new Map(DISCIPLINES.map((d) => [d.value, d]));

export const getDiscipline = (value?: string | null): DisciplineMeta =>
  DISCIPLINE_BY_VALUE.get(value as Discipline) ?? DISCIPLINES[DISCIPLINES.length - 1];

export const disciplineLabel = (value?: string | null) => getDiscipline(value).label;

/* ------------------------------------------------------------------
   Types de fichier
   ------------------------------------------------------------------ */

export interface FileTypeMeta {
  value: FileType;
  label: string;
  icon: LucideIcon;
}

export const FILE_TYPES: FileTypeMeta[] = [
  { value: 'pdf', get label() { return t('PDF'); }, icon: FileText },
  { value: 'document', get label() { return t('Document'); }, icon: File },
  { value: 'video', get label() { return t('Vidéo'); }, icon: Video },
  { value: 'image', get label() { return t('Image'); }, icon: ImageIcon },
  { value: 'audio', get label() { return t('Audio'); }, icon: Music },
  { value: 'link', get label() { return t('Lien'); }, icon: Link2 },
];

const FILE_TYPE_BY_VALUE = new Map(FILE_TYPES.map((f) => [f.value, f]));

export const getFileType = (value?: string | null): FileTypeMeta =>
  FILE_TYPE_BY_VALUE.get(value as FileType) ?? FILE_TYPES[1];

/* ------------------------------------------------------------------
   Formatage
   ------------------------------------------------------------------ */

// Formats recréés à la demande : ils suivent la langue choisie.
const relative = () => new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
const absolute = () => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric' });

/** « il y a 3 jours » en deçà d'un mois, sinon « 12 mars 2026 ». */
export const formatDate = (iso?: string): string => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const days = Math.round((date.getTime() - Date.now()) / 86_400_000);
  if (days === 0) return t("aujourd'hui");
  if (days > -30) return relative().format(days, 'day');
  return absolute().format(date);
};

/** 1 240 → « 1,2 k » : garde les listes alignées sans les surcharger. */
export const formatCount = (value = 0): string =>
  value < 1000 ? String(value) : new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(value);

/** Initiales pour les avatars de repli. */
export const initials = (name?: string): string =>
  (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || '?';
