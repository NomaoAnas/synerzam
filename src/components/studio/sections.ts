import { BookOpen, FileEdit, GraduationCap, LayoutDashboard, Library, type LucideIcon } from 'lucide-react';

import { t } from '@/i18n';
export type StudioSection = 'overview' | 'courses' | 'exercises' | 'exams' | 'books';

export interface StudioSectionMeta {
  id: StudioSection;
  /** Libellé du menu latéral. */
  label: string;
  /** Titre affiché dans l'en-tête du studio. */
  title: string;
  icon: LucideIcon;
}

export const STUDIO_SECTIONS: StudioSectionMeta[] = [
  { id: 'overview', get label() { return t('Vue d\'ensemble'); }, get title() { return t('Vue d\'ensemble'); }, icon: LayoutDashboard },
  { id: 'courses', get label() { return t('Cours'); }, get title() { return t('Mes cours'); }, icon: BookOpen },
  { id: 'exercises', get label() { return t('Exercices'); }, get title() { return t('Mes exercices'); }, icon: FileEdit },
  { id: 'exams', get label() { return t('Sujets'); }, get title() { return t('Mes sujets'); }, icon: GraduationCap },
  { id: 'books', get label() { return t('Ouvrages'); }, get title() { return t('Mes ouvrages'); }, icon: Library },
];

export const isStudioSection = (value: string | null): value is StudioSection =>
  STUDIO_SECTIONS.some((section) => section.id === value);
