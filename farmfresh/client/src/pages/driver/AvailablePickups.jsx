import { useState, useEffect } from 'react';
import { orderAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { MapPin, CheckCircle, Package } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AvailablePickups() {
  const [available, setAvailable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try { setAvailable(await orderAPI.getAvailableForDrivers()); }
    catch { toast.error('Failed to load pickups'); }
    finally { setLoading(false); }
  };

  const handleAccept = async (orderId) => {
    setAccepting(orderId);
    try {
      await orderAPI.acceptDelivery(orderId);
      toast.success('Delivery accepted! 🚗');
      load();
    } catch (err) { toast.error(err.message); }
    finally { setAccepting(null); }
  };

  if (loading) return <LoadingSpinner message="Loading available pickups..." />;

  return (
    <div className="page-content">
      <div className="mb-6 animate-fade-in">
        <h1 className="text-2xl font-bold text-white">Available Pickups 📦</h1>
        <p className="text-surface-400 text-sm mt-1">{available.length} orders ready for pickup</p>
      </div>

      {available.length === 0 ? (
        <div className="glass-card p-16 text-center animate-fade-in">
          <Package className="w-16 h-16 text-surface-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No pickups available</h3>
          <p className="text-surface-400">New orders will appear here when farmers mark them ready</p>
          <button onClick={load} className="btn-secondary mt-4">Refresh</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {available.map((order, i) => (
            <div key={order._id} className="glass-card p-5 animate-fade-in hover:border-primary-500/20 transition-all"
              style={{ animationDelay: `${i * 0.06}s` }}>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="font-bold text-white text-lg">#{order.orderNumber}</p>
                  <p className="text-xs text-surface-500">{new Date(order.createdAt).toLocaleString('en-IN')}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-primary-400">₹{order.deliveryFee || 20}</p>
                  <p className="text-[10px] text-surface-500">delivery fee</p>
                </div>
              </div>

              <div className="space-y-2.5 mb-4 text-sm">
                <div className="flex items-start gap-2.5 p-2.5 bg-surface-800/60 rounded-xl">
                  <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs">🌾</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-surface-500 font-medium uppercase">PICKUP FROM</p>
                    <p className="text-surface-200 font-medium">{order.items?.[0]?.farmer?.name}</p>
                    <p className="text-surface-400 text-xs">{order.items?.[0]?.farmer?.location?.city}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 bg-surface-800/60 rounded-xl">
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs">🏠</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-surface-500 font-medium uppercase">DELIVER TO</p>
                    <p className="text-surface-200 font-medium">{order.consumer?.name}</p>
                    <p className="text-surface-400 text-xs">{order.deliveryAddress?.address}, {order.deliveryAddress?.city}</p>
                  </div>
                </div>
              </div>

              {/* Items summary */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {order.items?.map((item) => (
                  <span key={item._id} className="badge-gray text-[10px]">{item.cropName} {item.quantity}kg</span>
                ))}
              </div>

              <div className="flex items-center justify-between mb-3 text-xs text-surface-400">
                <span>Order total: <span className="text-white font-semibold">₹{order.finalAmount}</span></span>
                <span className="capitalize">{order.paymentMethod === 'cod' ? '💵 COD' : '💳 Paid'}</span>
              </div>

              <button onClick={() => handleAccept(order._id)} disabled={accepting === order._id}
                className="btn-primary w-full py-2.5">
                {accepting === order._id ? (
                  <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Accepting...</span>
                ) : (
                  <><CheckCircle className="w-4 h-4" /> Accept Delivery</>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
