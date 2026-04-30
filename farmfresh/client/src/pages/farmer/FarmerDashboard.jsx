import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orderAPI, productAPI } from '../../services/api';
import StatsCard from '../../components/StatsCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Package, TrendingUp, AlertTriangle, Leaf, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSocket } from '../../context/SocketContext';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const { on } = useSocket();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [myOrders, productStats] = await Promise.all([
        orderAPI.getMyOrders(),
        productAPI.getStats(),
      ]);
      setOrders(myOrders);
      setStats(productStats);
    } catch { toast.error('Failed to load dashboard'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    loadData();
    const unsub = on('order:new', (order) => {
      setOrders((prev) => [order, ...prev]);
      toast.success(`New order received! #${order.orderNumber} 📦`, { duration: 5000 });
    });
    return unsub;
  }, []);

  if (loading) return <LoadingSpinner />;

  const pending = orders.filter((o) => o.status === 'pending').length;
  const delivered = orders.filter((o) => o.status === 'delivered').length;
  const totalRevenue = orders.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.totalAmount, 0);
  const lowStock = stats?.items?.filter((p) => p.quantity <= 10 && p.quantity > 0) || [];

  // Build chart data from last 7 days
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayOrders = orders.filter((o) => new Date(o.createdAt).toDateString() === d.toDateString());
    const dayRevenue = dayOrders.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.totalAmount, 0);
    return {
      name: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      revenue: dayRevenue,
      orders: dayOrders.length,
    };
  });

  return (
    <div className="page-content">
      <div className="flex items-start justify-between mb-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome, {user.name.split(' ')[0]}! 🌾</h1>
          <p className="text-surface-400 text-sm mt-0.5">{user.farmDetails?.farmName || 'Your Farm Dashboard'}</p>
        </div>
        {user.isVerified && <span className="badge-green"><CheckCircle className="w-3 h-3" /> Verified</span>}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="animate-fade-in stagger-1"><StatsCard title="Total Revenue" value={`₹${totalRevenue.toLocaleString('en-IN')}`} icon="💰" color="primary" trend="up" trendValue="+12%" /></div>
        <div className="animate-fade-in stagger-2"><StatsCard title="Total Orders" value={orders.length} icon="📦" color="blue" subtitle={`${pending} pending`} /></div>
        <div className="animate-fade-in stagger-3"><StatsCard title="Delivered" value={delivered} icon="✅" color="green" /></div>
        <div className="animate-fade-in stagger-4"><StatsCard title="Products" value={stats?.items?.length || 0} icon="🌿" color="accent" subtitle={`${stats?.totalSold || 0} kg sold`} /></div>
      </div>

      {/* Low Stock Alert */}
      {lowStock.length > 0 && (
        <div className="glass-card p-4 mb-6 border border-yellow-500/20 bg-yellow-500/5 animate-fade-in">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-yellow-400" />
            <p className="text-sm font-semibold text-yellow-300">Low Stock Alert</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStock.map((p) => (
              <span key={p._id} className="badge-yellow text-xs">{p.cropName}: {p.quantity}kg left</span>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 glass-card p-5 animate-fade-in">
          <h3 className="font-bold text-white mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-primary-400" />Weekly Revenue</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={11} axisLine={false} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `₹${v}`} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }}
                formatter={(v) => [`₹${v}`, 'Revenue']} />
              <Area type="monotone" dataKey="revenue" stroke="#22c55e" fill="url(#revGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top Product */}
        <div className="glass-card p-5 animate-fade-in stagger-2">
          <h3 className="font-bold text-white mb-4 flex items-center gap-2"><Leaf className="w-4 h-4 text-primary-400" />Top Product</h3>
          {stats?.items?.sort((a, b) => b.revenue - a.revenue).slice(0, 4).map((p, i) => (
            <div key={p._id} className="flex items-center gap-3 mb-3">
              <div className="w-6 h-6 rounded-full bg-primary-500/20 text-primary-400 flex items-center justify-center text-xs font-bold">{i + 1}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white font-medium truncate">{p.cropName}</p>
                <div className="w-full bg-surface-800 rounded-full h-1 mt-1">
                  <div className="bg-primary-500 h-1 rounded-full" style={{ width: `${Math.min(100, (p.revenue / (stats.totalRevenue || 1)) * 100)}%` }} />
                </div>
              </div>
              <span className="text-xs text-primary-400 font-bold">₹{p.revenue.toLocaleString('en-IN')}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="glass-card p-5 mt-6 animate-fade-in">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2"><Package className="w-4 h-4 text-primary-400" />Recent Orders</h3>
        {orders.length === 0 ? (
          <p className="text-center text-surface-500 py-8">No orders yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-white/[0.06]">
                <th className="text-left py-2 text-surface-400 font-medium">Order</th>
                <th className="text-left py-2 text-surface-400 font-medium">Customer</th>
                <th className="text-left py-2 text-surface-400 font-medium">Items</th>
                <th className="text-left py-2 text-surface-400 font-medium">Status</th>
                <th className="text-right py-2 text-surface-400 font-medium">Amount</th>
              </tr></thead>
              <tbody>
                {orders.slice(0, 8).map((o) => (
                  <tr key={o._id} className="border-b border-white/[0.03] hover:bg-white/[0.02]">
                    <td className="py-2.5 text-white font-medium">#{o.orderNumber}</td>
                    <td className="py-2.5 text-surface-300">{o.consumer?.name}</td>
                    <td className="py-2.5 text-surface-400 text-xs">{o.items?.map(i => i.cropName).join(', ')}</td>
                    <td className="py-2.5"><StatusBadge status={o.status} /></td>
                    <td className="py-2.5 text-right text-white font-semibold">₹{o.totalAmount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
