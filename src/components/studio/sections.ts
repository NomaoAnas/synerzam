import { BookLock, BookOpen, FileEdit, GraduationCap, LayoutDashboard, Library, type LucideIcon } from 'lucide-react';

export type StudioSection = 'overview' | 'library' | 'courses' | 'exercises' | 'exams' | 'books';

export interface StudioSectionMeta {
  id: StudioSection;
  /** Libellé du menu latéral. */
  label: string;
  /** Titre affiché dans l'en-tête du studio. */
  title: string;
  icon: LucideIcon;
}

export const STUDIO_SECTIONS: StudioSectionMeta[] = [
  { id: 'overview', label: "Vue d'ensemble", title: "Vue d'ensemble", icon: LayoutDashboard },
  { id: 'library', label: 'Ma bibliothèque', title: 'Ma bibliothèque personnelle', icon: BookLock },
  { id: 'courses', label: 'Cours', title: 'Mes cours', icon: BookOpen },
  { id: 'exercises', label: 'Exercices', title: 'Mes exercices', icon: FileEdit },
  { id: 'exams', label: 'Sujets', title: 'Mes sujets', icon: GraduationCap },
  { id: 'books', label: 'Ouvrages', title: 'Mes ouvrages', icon: Library },
];

export const isStudioSection = (value: string | null): value is StudioSection =>
  STUDIO_SECTIONS.some((section) => section.id === value);
