import { useState, useEffect } from 'react';
import { orderAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { Clock, MapPin } from 'lucide-react';

export default function DriverHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderAPI.getMyOrders().then((all) => setOrders(all.filter((o) => o.status === 'delivered')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const totalEarnings = orders.reduce((s, o) => s + (o.deliveryFee || 20), 0);

  return (
    <div className="page-content">
      <div className="flex items-center justify-between mb-6 animate-fade-in">
        <h1 className="text-2xl font-bold text-white">Delivery History 📋</h1>
        <div className="glass-card px-4 py-2 text-right">
          <p className="text-xs text-surface-400">Total Earned</p>
          <p className="text-xl font-bold text-primary-400">₹{totalEarnings.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="glass-card p-16 text-center animate-fade-in">
          <Clock className="w-16 h-16 text-surface-600 mx-auto mb-4" />
          <p className="text-surface-400">No completed deliveries yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order, i) => (
            <div key={order._id} className="glass-card p-4 flex items-center gap-4 animate-fade-in" style={{ animationDelay: `${i * 0.04}s` }}>
              <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center text-xl flex-shrink-0">✅</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-white font-bold text-sm">#{order.orderNumber}</span>
                  <StatusBadge status={order.status} />
                </div>
                <p className="text-xs text-surface-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {order.deliveryAddress?.city}
                  <span className="mx-1">·</span>
                  <Clock className="w-3 h-3" /> {order.deliveredAt ? new Date(order.deliveredAt).toLocaleDateString('en-IN') : '-'}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-primary-400 font-bold">₹{order.deliveryFee || 20}</p>
                <p className="text-xs text-surface-500">fee earned</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
