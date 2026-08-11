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
    <div className={`bg-gradient-to-br ${statusColors[status]} border rounded-xl p-6 backdrop-blur-sm`}>
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-lg bg-black/20 ${iconColors[status]}`}>
          <Icon size={24} />
        </div>
        {trend && (
          <span className="text-xs text-gray-400 bg-black/20 px-2 py-1 rounded">
            {trend}
          </span>
        )}
      </div>

      <div>
        <p className="text-gray-400 text-sm mb-1">{title}</p>
        <p className="text-white text-3xl font-semibold">{value}</p>
      </div>
    </div>
  );
}
