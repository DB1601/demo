import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { Package, Search } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    adminAPI.getOrders().then(setOrders).catch(() => toast.error('Failed')).finally(() => setLoading(false));
  }, []);

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const matchSearch = !search || o.orderNumber?.includes(search) || o.consumer?.name?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 animate-fade-in">
        <h1 className="text-2xl font-bold text-white">All Orders ({orders.length})</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by order # or customer..."
            className="input-field pl-9 py-2 w-60" />
        </div>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {['all', 'pending', 'confirmed', 'in_transit', 'delivered', 'cancelled'].map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all border ${
              statusFilter === s ? 'border-primary-500/50 bg-primary-500/10 text-primary-400' : 'border-white/[0.06] text-surface-400 hover:text-white hover:border-white/10'
            }`}>
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="glass-card overflow-hidden animate-fade-in">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] bg-surface-800/30">
                {['Order #', 'Customer', 'Items', 'Total', 'Delivery', 'Status', 'Payment', 'Driver', 'Date'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-surface-400 font-medium text-xs whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o._id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3 text-white font-bold">#{o.orderNumber}</td>
                  <td className="px-4 py-3 text-surface-300">{o.consumer?.name}</td>
                  <td className="px-4 py-3 text-surface-400 text-xs">{o.items?.map((i) => i.cropName).join(', ')}</td>
                  <td className="px-4 py-3 text-primary-400 font-semibold">₹{o.finalAmount}</td>
                  <td className="px-4 py-3 text-surface-400">₹{o.deliveryFee}</td>
                  <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                  <td className="px-4 py-3"><StatusBadge status={o.paymentStatus} /></td>
                  <td className="px-4 py-3 text-surface-400 text-xs">{o.driver?.name || <span className="text-surface-600">Unassigned</span>}</td>
                  <td className="px-4 py-3 text-surface-500 text-xs whitespace-nowrap">{new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="text-center py-12 text-surface-500">No orders found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
