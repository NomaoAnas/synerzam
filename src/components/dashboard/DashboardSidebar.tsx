import { BookOpen, FileEdit, GraduationCap, LayoutDashboard, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type DashboardSection = 'overview' | 'courses' | 'exercises' | 'exams';

interface DashboardSidebarProps {
  currentSection: DashboardSection;
  coursesCount: number;
  exercisesCount: number;
  examsCount: number;
  onSectionChange: (section: DashboardSection) => void;
  sidebarOpen: boolean;
  onCloseSidebar: () => void;
}

export function DashboardSidebar({
  currentSection,
  coursesCount,
  exercisesCount,
  examsCount,
  onSectionChange,
  sidebarOpen,
  onCloseSidebar,
}: DashboardSidebarProps) {
  const items = [
    { id: 'overview' as const, icon: LayoutDashboard, label: "Vue d'ensemble", count: undefined },
    { id: 'courses' as const, icon: BookOpen, label: 'Mes cours', count: coursesCount },
    { id: 'exercises' as const, icon: FileEdit, label: 'Mes exercices', count: exercisesCount },
    { id: 'exams' as const, icon: GraduationCap, label: "Mes sujets d'examen", count: examsCount },
  ];

  return (
    <>
      {/* Voile de fond sur mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-foreground/20 lg:hidden" onClick={onCloseSidebar} aria-hidden />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-72 shrink-0 border-r border-border bg-sidebar transition-transform duration-200 lg:sticky lg:top-16 lg:z-0 lg:h-[calc(100vh-4rem)] lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-full flex-col p-4">
          <div className="mb-4 flex items-center justify-between px-2 pt-2 lg:pt-0">
            <span className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Mon espace
            </span>
            <Button variant="ghost" size="icon" onClick={onCloseSidebar} className="lg:hidden" aria-label="Fermer">
              <X className="h-4 w-4" aria-hidden />
            </Button>
          </div>

          <nav className="space-y-1" aria-label="Sections du tableau de bord">
            {items.map(({ id, icon: Icon, label, count }) => {
              const active = currentSection === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    onSectionChange(id);
                    onCloseSidebar();
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors',
                    active
                      ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground hover:bg-sidebar-accent/60',
                  )}
                >
                  <Icon className="h-[1.15rem] w-[1.15rem] shrink-0" aria-hidden />
                  <span className="flex-1 text-left">{label}</span>
                  {count !== undefined && (
                    <span className="font-numeric text-xs text-muted-foreground">{count}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
