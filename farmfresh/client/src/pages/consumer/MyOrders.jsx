import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderAPI } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Package, MapPin, Clock, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    orderAPI.getMyOrders().then(setOrders).catch(() => toast.error('Failed to load orders')).finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? orders : orders.filter((o) =>
    filter === 'active' ? !['delivered', 'cancelled'].includes(o.status) : o.status === filter
  );

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 animate-fade-in">
        <h1 className="text-2xl font-bold text-white">My Orders</h1>
        <div className="flex gap-2 bg-surface-800 p-1 rounded-xl border border-white/[0.06]">
          {[{ v: 'all', l: 'All' }, { v: 'active', l: 'Active' }, { v: 'delivered', l: 'Delivered' }, { v: 'cancelled', l: 'Cancelled' }].map(({ v, l }) => (
            <button key={v} onClick={() => setFilter(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filter === v ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:text-white'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card p-16 text-center animate-fade-in">
          <Package className="w-16 h-16 text-surface-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No orders yet</h3>
          <p className="text-surface-400 mb-6">Start shopping from local farmers</p>
          <Link to="/marketplace" className="btn-primary">Browse Marketplace</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order, i) => {
            const isActive = !['delivered', 'cancelled'].includes(order.status);
            return (
              <div key={order._id} className="glass-card p-5 animate-fade-in hover:border-white/10 transition-all"
                style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white font-bold">#{order.orderNumber}</span>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="text-xs text-surface-500">{new Date(order.createdAt).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-primary-400 font-bold text-lg">₹{order.finalAmount}</span>
                    {isActive && (
                      <Link to={`/orders/${order._id}/track`} className="btn-primary text-xs px-3 py-1.5">
                        <ExternalLink className="w-3 h-3" /> Track
                      </Link>
                    )}
                  </div>
                </div>

                {/* Items */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {order.items?.map((item) => (
                    <div key={item._id} className="flex items-center gap-2 bg-surface-800/60 px-3 py-1.5 rounded-lg text-xs">
                      {item.image && <img src={item.image} alt={item.cropName} className="w-5 h-5 rounded object-cover" />}
                      <span className="text-surface-300">{item.cropName}</span>
                      <span className="text-surface-500">{item.quantity}kg</span>
                    </div>
                  ))}
                </div>

                {/* Status timeline (simplified) */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  {['pending', 'confirmed', 'picked', 'in_transit', 'delivered'].map((s, idx) => {
                    const statuses = ['pending', 'confirmed', 'preparing', 'ready', 'picked', 'in_transit', 'delivered'];
                    const currentIdx = statuses.indexOf(order.status);
                    const stepIdx = statuses.indexOf(s);
                    const done = stepIdx <= currentIdx && order.status !== 'cancelled';
                    const labels = { pending: 'Placed', confirmed: 'Confirmed', picked: 'Picked', in_transit: 'In Transit', delivered: 'Delivered' };
                    return (
                      <div key={s} className="flex items-center flex-shrink-0">
                        <div className={`flex flex-col items-center gap-1`}>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-all ${
                            done ? 'bg-primary-500 border-primary-500 text-white' : 'bg-surface-800 border-surface-700 text-surface-500'
                          }`}>
                            {done ? '✓' : idx + 1}
                          </div>
                          <span className={`text-[9px] font-medium ${done ? 'text-primary-400' : 'text-surface-600'}`}>{labels[s]}</span>
                        </div>
                        {idx < 4 && <div className={`w-8 h-0.5 mb-4 mx-0.5 ${done ? 'bg-primary-500/50' : 'bg-surface-800'}`} />}
                      </div>
                    );
                  })}
                </div>

                {/* Delivery info */}
                <div className="flex items-center gap-4 mt-2 text-xs text-surface-500">
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{order.deliveryAddress?.city}</span>
                  {order.driver && <span className="flex items-center gap-1">🚗 {order.driver.name}</span>}
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Delivery: ₹{order.deliveryFee}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
