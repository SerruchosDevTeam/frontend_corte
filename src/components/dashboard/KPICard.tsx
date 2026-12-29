import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  status?: 'normal' | 'warning' | 'critical' | 'blue';
}

export function KPICard({ title, value, icon: Icon, trend, status = 'normal' }: KPICardProps) {
  const statusColors = {
    normal: 'from-emerald-500/20 to-emerald-600/20 border-emerald-500/30',
    warning: 'from-amber-500/20 to-amber-600/20 border-amber-500/30',
    critical: 'from-red-500/20 to-red-600/20 border-red-500/30',
    blue: 'from-blue-500/20 to-blue-600/20 border-blue-500/30',
  };

  const iconColors = {
    normal: 'text-emerald-400',
    warning: 'text-amber-400',
    critical: 'text-red-400',
    blue: 'text-blue-400',
  };

  return (
    <div className={`bg-gradient-to-br ${statusColors[status]} border rounded-xl p-4 backdrop-blur-sm flex flex-col justify-between gap-2.5`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`p-2 rounded-lg bg-black/20 shrink-0 ${iconColors[status]}`}>
            <Icon size={20} />
          </div>
          <p className="text-gray-300 text-xs sm:text-sm font-medium truncate">{title}</p>
        </div>
        {trend && (
          <span className="text-[11px] text-gray-300 bg-black/25 px-2 py-0.5 rounded shrink-0">
            {trend}
          </span>
        )}
      </div>

      <p className="text-white text-3xl font-bold leading-none pl-0.5">{value}</p>
    </div>
  );
}
