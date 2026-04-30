import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { productAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatsCard from '../../components/StatsCard';
import { TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

export default function FarmerEarnings() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productAPI.getStats().then(setStats).catch(() => toast.error('Failed')).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const chartData = stats?.items?.map((p) => ({
    name: p.cropName.substring(0, 10),
    sold: p.soldQuantity,
    revenue: p.revenue,
  })) || [];

  return (
    <div className="page-content">
      <h1 className="text-2xl font-bold text-white mb-6 animate-fade-in">Earnings & Analytics 💰</h1>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <div className="animate-fade-in stagger-1"><StatsCard title="Total Revenue" value={`₹${stats?.totalRevenue?.toLocaleString('en-IN') || 0}`} icon="💰" color="primary" /></div>
        <div className="animate-fade-in stagger-2"><StatsCard title="Total Sold" value={`${stats?.totalSold || 0} kg`} icon="📦" color="blue" /></div>
        <div className="animate-fade-in stagger-3"><StatsCard title="Products" value={stats?.items?.length || 0} icon="🌾" color="accent" /></div>
      </div>

      <div className="glass-card p-5 mb-6 animate-fade-in">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-primary-400" />Revenue per Product</h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="earningsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={11} axisLine={false} tickLine={false} />
            <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `₹${v}`} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }}
              formatter={(v, n) => [n === 'revenue' ? `₹${v}` : `${v} kg`, n === 'revenue' ? 'Revenue' : 'Sold']} />
            <Area type="monotone" dataKey="revenue" stroke="#22c55e" fill="url(#earningsGrad)" strokeWidth={2} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="glass-card p-5 animate-fade-in">
        <h3 className="font-bold text-white mb-4">Product Breakdown</h3>
        <div className="space-y-3">
          {stats?.items?.sort((a, b) => b.revenue - a.revenue).map((p) => (
            <div key={p._id} className="flex items-center gap-4 p-3 bg-surface-800/50 rounded-xl">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-surface-700 flex-shrink-0">
                {p.image ? <img src={p.image} alt={p.cropName} className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center text-xl">🌾</div>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">{p.cropName}</p>
                <div className="w-full bg-surface-700 rounded-full h-1 mt-1.5">
                  <div className="bg-primary-500 h-1 rounded-full"
                    style={{ width: `${Math.min(100, (p.revenue / (stats.totalRevenue || 1)) * 100)}%` }} />
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-white font-bold">₹{p.revenue.toLocaleString('en-IN')}</p>
                <p className="text-xs text-surface-400">{p.soldQuantity}kg sold</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
