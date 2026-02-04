import { LucideIcon } from 'lucide-react';

interface StatItem {
  icon: LucideIcon;
  label: string;
  value: string;
  color: string;
}

interface StatsSectionProps {
  stats: StatItem[];
}

export const StatsSection = ({ stats }: StatsSectionProps) => {
  return (
    <div className="mt-16 grid grid-cols-2 gap-4 md:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="rounded-2xl bg-primary-foreground/10 backdrop-blur-sm p-6 text-center"
          >
            <Icon className={`mx-auto h-8 w-8 ${stat.color === 'text-primary' ? 'text-primary-foreground' : stat.color}`} />
            <p className="mt-3 text-2xl font-bold text-primary-foreground">{stat.value}</p>
            <p className="text-sm text-primary-foreground/70">{stat.label}</p>
          </div>
        );
      })}
    </div>
  );
};
