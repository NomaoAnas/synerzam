import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  BookOpen,
  FileEdit,
  ClipboardList,
  BarChart3,
  CheckCircle2,
  X,
} from 'lucide-react';

type Section = 'overview' | 'analytics' | 'courses' | 'exercises' | 'tests' | 'passed-tests';

interface SidebarItem {
  id: Section;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  count?: number;
  color: string;
}

interface DashboardSidebarProps {
  currentSection: Section;
  coursesCount: number;
  exercisesCount: number;
  testsCount: number;
  onSectionChange: (section: Section) => void;
  sidebarOpen: boolean;
  onCloseSidebar: () => void;
}

export function DashboardSidebar({
  currentSection,
  coursesCount,
  exercisesCount,
  testsCount,
  onSectionChange,
  sidebarOpen,
  onCloseSidebar,
}: DashboardSidebarProps) {
  const sidebarItems: SidebarItem[] = [
    { id: 'overview', icon: LayoutDashboard, label: 'Vue d\'ensemble', color: 'text-violet-600' },
    { id: 'analytics', icon: BarChart3, label: 'Analytics', color: 'text-pink-600' },
    { id: 'courses', icon: BookOpen, label: 'Mes Cours', count: coursesCount, color: 'text-violet-600' },
    { id: 'exercises', icon: FileEdit, label: 'Mes Exercices', count: exercisesCount, color: 'text-emerald-600' },
    { id: 'tests', icon: ClipboardList, label: 'Mes Tests', count: testsCount, color: 'text-orange-600' },
    { id: 'passed-tests', icon: CheckCircle2, label: 'Tests Passés', color: 'text-blue-600' },
  ];

  return (
    <aside className={`
      fixed lg:static top-0 left-0 z-30 h-screen
      w-72 bg-white border-r border-border 
      transform transition-transform duration-300 ease-in-out
      lg:transform-none flex-shrink-0 overflow-hidden
      ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
    `}>
      <div className="h-full flex flex-col">
        {/* Logo/Header */}
        <div className="p-6 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-violet-600 flex items-center justify-center">
              <LayoutDashboard className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-2xl">Dashboard</h2>
              
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onCloseSidebar}
              className="lg:hidden"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Navigation - Non scrollable */}
        <nav className="flex-1 p-4 space-y-2 overflow-hidden">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentSection === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSectionChange(item.id);
                  onCloseSidebar();
                }}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl
                  transition-all duration-200
                  ${isActive
                    ? 'bg-violet-600 text-white '
                    : 'hover:bg-muted text-foreground'
                  }
                `}
              >
                <Icon className={`w-5 h-5 ${!isActive ? item.color : ''}`} />
                <span className="font-medium flex-1 text-left">{item.label}</span>
                {item.count !== undefined && (
                  <Badge
                    variant={isActive ? 'secondary' : 'outline'}
                    className={isActive ? 'bg-white/20 text-white border-white/30' : ''}
                  >
                    {item.count}
                  </Badge>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
