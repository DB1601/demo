import { ArrowUp, ArrowDown, Minus } from 'lucide-react';

const colorMap = {
  primary: 'text-primary-400 bg-primary-500/10 border-primary-500/15',
  green: 'text-primary-400 bg-primary-500/10 border-primary-500/15',
  blue: 'text-blue-400 bg-blue-500/10 border-blue-500/15',
  accent: 'text-accent-400 bg-accent-500/10 border-accent-500/15',
  orange: 'text-accent-400 bg-accent-500/10 border-accent-500/15',
  purple: 'text-purple-400 bg-purple-500/10 border-purple-500/15',
  yellow: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/15',
  red: 'text-red-400 bg-red-500/10 border-red-500/15',
};

export default function StatsCard({ title, value, icon, color = 'primary', subtitle, trend, trendValue }) {
  const colors = colorMap[color] || colorMap.primary;
  return (
    <div className="glass-card p-5 animate-fade-in">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl border ${colors}`}>
          {icon}
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg ${
            trend === 'up' ? 'text-primary-400 bg-primary-500/10' : trend === 'down' ? 'text-red-400 bg-red-500/10' : 'text-surface-400 bg-surface-800'
          }`}>
            {trend === 'up' ? <ArrowUp className="w-3 h-3" /> : trend === 'down' ? <ArrowDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
            {trendValue}
          </div>
        )}
      </div>
      <p className="text-3xl font-bold text-white mb-1">{value}</p>
      <p className="text-sm text-surface-400">{title}</p>
      {subtitle && <p className="text-xs text-surface-500 mt-1">{subtitle}</p>}
    </div>
  );
}
