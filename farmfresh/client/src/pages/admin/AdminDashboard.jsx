import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import StatsCard from '../../components/StatsCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Users, Package, TrendingUp, Truck } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLE_COLORS = ['#22c55e', '#3b82f6', '#f97316', '#a855f7', '#eab308'];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('week');

  useEffect(() => {
    adminAPI.getStats(timeframe).then(setStats).catch(() => toast.error('Failed')).finally(() => setLoading(false));
  }, [timeframe]);

  const reloadStats = () => {
    setLoading(true);
    adminAPI.getStats(timeframe).then(setStats).finally(() => setLoading(false));
  };

  useEffect(() => { if (stats) reloadStats(); }, [timeframe]);

  if (loading) return <LoadingSpinner message="Loading admin dashboard..." />;
  if (!stats) return null;

  const roleData = [
    { name: 'Farmers', value: stats.totalFarmers },
    { name: 'Consumers', value: stats.totalConsumers },
    { name: 'Drivers', value: stats.totalDrivers },
    { name: 'Helpers', value: stats.totalHelpers },
    { name: 'Admins', value: stats.totalUsers - stats.totalFarmers - stats.totalConsumers - stats.totalDrivers - stats.totalHelpers },
  ].filter((d) => d.value > 0);

  return (
    <div className="page-content">
      <div className="flex items-center justify-between mb-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Dashboard 🛡️</h1>
          <p className="text-surface-400 text-sm">FarmFresh Direct — Platform Overview</p>
        </div>
        <div className="flex gap-1 bg-surface-800 p-1 rounded-xl border border-white/[0.06]">
          {['day', 'week', 'month', 'year'].map((t) => (
            <button key={t} onClick={() => setTimeframe(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${timeframe === t ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:text-white'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="animate-fade-in stagger-1"><StatsCard title="Total Revenue" value={`₹${stats.totalRevenue?.toLocaleString('en-IN') || 0}`} icon="💰" color="primary" trend="up" trendValue="+18%" /></div>
        <div className="animate-fade-in stagger-2"><StatsCard title="Total Users" value={stats.totalUsers} icon="👥" color="blue" subtitle={`${stats.totalFarmers} farmers`} /></div>
        <div className="animate-fade-in stagger-3"><StatsCard title="Total Orders" value={stats.totalOrders} icon="📦" color="accent" subtitle={`${stats.pendingOrders} pending`} /></div>
        <div className="animate-fade-in stagger-4"><StatsCard title="Delivery Rate" value={`${stats.deliveryRate}%`} icon="✅" color="green" /></div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="animate-fade-in"><StatsCard title="Active Product" value={stats.totalProduct} icon="🌿" color="primary" /></div>
        <div className="animate-fade-in stagger-1"><StatsCard title="Delivered" value={stats.deliveredOrders} icon="🚚" color="green" /></div>
        <div className="animate-fade-in stagger-2"><StatsCard title="Bulk Orders" value={stats.activeBulkOrders} icon="⚡" color="purple" /></div>
        <div className="animate-fade-in stagger-3"><StatsCard title="Drivers" value={stats.totalDrivers} icon="🏍️" color="accent" /></div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 glass-card p-5 animate-fade-in">
          <h3 className="font-bold text-white mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-primary-400" />Revenue & Orders</h3>
          {stats.chartData?.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.chartData} barSize={8} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }} />
                <Bar dataKey="sales" name="Revenue (₹)" fill="#22c55e" radius={[4, 4, 0, 0]} opacity={0.9} />
                <Bar dataKey="orders" name="Orders" fill="#3b82f6" radius={[4, 4, 0, 0]} opacity={0.7} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-44 text-surface-500 text-sm">No data for this period</div>
          )}
        </div>

        {/* Role Distribution */}
        <div className="glass-card p-5 animate-fade-in stagger-2">
          <h3 className="font-bold text-white mb-4 flex items-center gap-2"><Users className="w-4 h-4 text-primary-400" />User Roles</h3>
          {roleData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={roleData} dataKey="value" cx="50%" cy="50%" outerRadius={65} innerRadius={35}>
                  {roleData.map((_, i) => <Cell key={i} fill={ROLE_COLORS[i % ROLE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-44 text-surface-500 text-sm">No users yet</div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="glass-card p-5 animate-fade-in">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2"><Package className="w-4 h-4 text-primary-400" />Recent Orders</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06]">
                {['Order #', 'Customer', 'Amount', 'Status', 'Payment', 'Date'].map((h) => (
                  <th key={h} className="text-left py-2 pr-4 text-surface-400 font-medium text-xs whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(stats.recentOrders || []).map((o) => (
                <tr key={o._id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                  <td className="py-2.5 pr-4 text-white font-medium">#{o.orderNumber}</td>
                  <td className="py-2.5 pr-4 text-surface-300">{o.consumer?.name}</td>
                  <td className="py-2.5 pr-4 text-primary-400 font-semibold">₹{o.finalAmount}</td>
                  <td className="py-2.5 pr-4"><StatusBadge status={o.status} /></td>
                  <td className="py-2.5 pr-4"><StatusBadge status={o.paymentStatus} /></td>
                  <td className="py-2.5 text-surface-500 text-xs whitespace-nowrap">{new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
