import { useState, useEffect } from 'react';
import { orderAPI } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Package, CheckCircle, XCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSocket } from '../../context/SocketContext';

const STATUS_ACTIONS = {
  pending: [{ status: 'confirmed', label: 'Confirm Order', color: 'btn-primary' }, { status: 'cancelled', label: 'Reject', color: 'btn-danger' }],
  confirmed: [{ status: 'preparing', label: 'Start Preparing', color: 'btn-primary' }],
  preparing: [{ status: 'ready', label: 'Mark Ready for Pickup', color: 'btn-primary' }],
  ready: [],
  picked: [],
  in_transit: [],
  delivered: [],
  cancelled: [],
};

export default function FarmerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const { on } = useSocket();

  const loadOrders = async () => {
    try { setOrders(await orderAPI.getMyOrders()); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    loadOrders();
    const unsub = on('order:new', (order) => {
      setOrders((prev) => [order, ...prev]);
      toast.success(`New order #${order.orderNumber}! 📦`);
    });
    return unsub;
  }, []);

  const handleAction = async (orderId, status) => {
    try {
      await orderAPI.updateStatus(orderId, { status });
      toast.success(`Order marked as ${status}`);
      loadOrders();
    } catch (err) { toast.error(err.message); }
  };

  if (loading) return <LoadingSpinner />;

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
  const pending = orders.filter((o) => o.status === 'pending').length;

  return (
    <div className="page-content">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-white">Orders</h1>
          {pending > 0 && <p className="text-yellow-400 text-sm mt-0.5">⚡ {pending} pending orders need attention</p>}
        </div>
        <div className="flex flex-wrap gap-2 bg-surface-800 p-1 rounded-xl border border-white/[0.06]">
          {['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'all'].map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${filter === s ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:text-white'}`}>
              {s} {s !== 'all' && orders.filter((o) => o.status === s).length > 0 && `(${orders.filter((o) => o.status === s).length})`}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card p-16 text-center animate-fade-in">
          <Package className="w-16 h-16 text-surface-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No {filter} orders</h3>
          <p className="text-surface-400">Orders will appear here when customers place them</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order, i) => (
            <div key={order._id} className={`glass-card p-5 animate-fade-in transition-all ${order.status === 'pending' ? 'border-yellow-500/20' : ''}`}
              style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-white font-bold">#{order.orderNumber}</span>
                    <StatusBadge status={order.status} />
                    {order.status === 'pending' && (
                      <span className="badge-yellow text-[10px] animate-pulse">New!</span>
                    )}
                  </div>
                  <p className="text-xs text-surface-500">{new Date(order.createdAt).toLocaleString('en-IN')}</p>
                </div>
                <div className="text-right">
                  <p className="text-primary-400 font-bold text-lg">₹{order.totalAmount}</p>
                  <p className="text-xs text-surface-500 capitalize">{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online'}</p>
                </div>
              </div>

              {/* Items for this farmer */}
              <div className="space-y-2 mb-4">
                {order.items?.filter((item) => item.farmer?.toString() === item.farmer?._id?.toString() || true).map((item) => (
                  <div key={item._id} className="flex items-center gap-3 p-2.5 bg-surface-800/60 rounded-xl">
                    {item.image && <img src={item.image} alt={item.cropName} className="w-10 h-10 rounded-lg object-cover" />}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">{item.cropName}</p>
                      <p className="text-xs text-surface-400">{item.quantity} {item.unit || 'kg'} × ₹{item.pricePerKg}</p>
                    </div>
                    <span className="text-white font-semibold text-sm">₹{item.subtotal}</span>
                  </div>
                ))}
              </div>

              {/* Customer info */}
              <div className="flex items-center justify-between py-2 border-t border-white/[0.06]">
                <div className="text-xs text-surface-400">
                  <span>👤 {order.consumer?.name}</span>
                  <span className="mx-2">·</span>
                  <span>📍 {order.deliveryAddress?.city}</span>
                </div>
                <div className="flex gap-2">
                  {(STATUS_ACTIONS[order.status] || []).map(({ status, label, color }) => (
                    <button key={status} onClick={() => handleAction(order._id, status)} className={`${color} text-xs px-3 py-1.5`}>
                      {status === 'confirmed' ? <CheckCircle className="w-3 h-3" /> : status === 'cancelled' ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
