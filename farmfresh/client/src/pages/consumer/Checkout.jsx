import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { orderAPI } from '../../services/api';
import { MapPin, CreditCard, Banknote, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Checkout() {
  const { items, totalAmount, clearCart } = useCart();
  const { location } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    address: user?.location?.address || '',
    city: user?.location?.city || '',
    pincode: user?.location?.pincode || '',
    paymentMethod: 'cod',
    notes: '',
  });
  const [fee, setFee] = useState({ fee: 30, breakdown: { baseFee: 20, distanceFee: 10, distanceKm: 1.5, surgeFee: 0 }, isFree: false });
  const [loading, setLoading] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (location && totalAmount > 0) {
      const fromCoords = [location.lng, location.lat];
      orderAPI.calculateFee({ fromCoords, toCoords: fromCoords, orderAmount: totalAmount })
        .then(setFee).catch(() => {});
    }
  }, [location, totalAmount]);

  const finalAmount = fee.isFree ? totalAmount : totalAmount + fee.fee;

  const handlePlace = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error('Cart is empty');
    setLoading(true);
    try {
      const orderData = {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, cropName: i.cropName })),
        deliveryAddress: {
          address: form.address, city: form.city, pincode: form.pincode,
          coordinates: location ? [location.lng, location.lat] : [0, 0],
        },
        paymentMethod: form.paymentMethod,
        notes: form.notes,
        fromCoords: location ? [location.lng, location.lat] : undefined,
      };
      const order = await orderAPI.create(orderData);
      clearCart();
      setPlacedOrder(order);
      setPlaced(true);
      toast.success('Order placed successfully! 🎉');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (placed && placedOrder) {
    return (
      <div className="page-content max-w-md mx-auto text-center">
        <div className="glass-card p-10 animate-scale-in">
          <div className="w-20 h-20 bg-primary-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border-2 border-primary-500/40">
            <CheckCircle className="w-10 h-10 text-primary-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Order Placed! 🎉</h2>
          <p className="text-surface-400 mb-2">Your order #{placedOrder.orderNumber} is confirmed.</p>
          <p className="text-surface-500 text-sm mb-6">Farmers have been notified and will prepare your order.</p>
          <div className="bg-surface-800/60 rounded-xl p-4 mb-6 text-left space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-surface-400">Total</span><span className="text-white font-bold">₹{placedOrder.finalAmount}</span></div>
            <div className="flex justify-between"><span className="text-surface-400">Payment</span><span className="text-white capitalize">{placedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online'}</span></div>
            <div className="flex justify-between"><span className="text-surface-400">Status</span><span className="text-yellow-400">Pending</span></div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => navigate(`/orders/${placedOrder._id}/track`)} className="btn-primary flex-1">Track Order</button>
            <button onClick={() => navigate('/marketplace')} className="btn-secondary flex-1">Shop More</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-6 animate-fade-in">Checkout</h1>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Delivery Form */}
        <form onSubmit={handlePlace} className="space-y-4 animate-fade-in">
          <div className="glass-card p-5">
            <h3 className="font-bold text-white mb-4 flex items-center gap-2"><MapPin className="w-4 h-4 text-primary-400" />Delivery Address</h3>
            <div className="space-y-3">
              <div className="form-group">
                <label className="form-label">Street Address</label>
                <input className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="14, MG Road" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Bengaluru" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input className="input-field" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    placeholder="560001" required maxLength={6} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <textarea className="textarea-field" rows={2} value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Delivery instructions..." />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-white mb-4 flex items-center gap-2"><CreditCard className="w-4 h-4 text-primary-400" />Payment Method</h3>
            <div className="space-y-2">
              {[
                { value: 'cod', label: 'Cash on Delivery', icon: <Banknote className="w-5 h-5" />, desc: 'Pay when your order arrives' },
                { value: 'online', label: 'Online Payment', icon: <CreditCard className="w-5 h-5" />, desc: 'Pay securely via card/UPI' },
              ].map((m) => (
                <label key={m.value} className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  form.paymentMethod === m.value ? 'border-primary-500/50 bg-primary-500/5' : 'border-white/[0.06] hover:border-white/10'
                }`}>
                  <input type="radio" name="payment" value={m.value} checked={form.paymentMethod === m.value}
                    onChange={() => setForm({ ...form, paymentMethod: m.value })} className="hidden" />
                  <div className={form.paymentMethod === m.value ? 'text-primary-400' : 'text-surface-400'}>{m.icon}</div>
                  <div>
                    <p className="text-sm font-semibold text-white">{m.label}</p>
                    <p className="text-xs text-surface-400">{m.desc}</p>
                  </div>
                  {form.paymentMethod === m.value && <CheckCircle className="w-4 h-4 text-primary-400 ml-auto" />}
                </label>
              ))}
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
            {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Placing order...</span>
              : `Place Order · ₹${finalAmount.toFixed(0)}`}
          </button>
        </form>

        {/* Summary */}
        <div className="space-y-4 animate-fade-in stagger-2">
          <div className="glass-card p-5">
            <h3 className="font-bold text-white mb-4">Order Summary</h3>
            <div className="space-y-3 mb-4">
              {items.map((item) => (
                <div key={item.productId} className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-800 flex-shrink-0">
                    {item.image ? <img src={item.image} alt={item.cropName} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xl">🌾</div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{item.cropName}</p>
                    <p className="text-xs text-surface-400">{item.quantity} {item.unit || 'kg'} × ₹{item.pricePerKg}</p>
                  </div>
                  <span className="text-white text-sm font-semibold">₹{(item.quantity * item.pricePerKg).toFixed(0)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-white/[0.06] pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-surface-300"><span>Subtotal</span><span>₹{totalAmount.toFixed(0)}</span></div>
              <div className="flex justify-between text-surface-300">
                <span>Delivery ({fee.breakdown?.distanceKm} km)</span>
                <span className={fee.isFree ? 'text-primary-400 font-semibold' : ''}>{fee.isFree ? 'FREE' : `₹${fee.fee}`}</span>
              </div>
              {!fee.isFree && fee.breakdown?.surgeFee > 0 && (
                <div className="flex justify-between text-accent-400 text-xs"><span>⚡ Surge pricing</span><span>×{fee.breakdown.surgeMultiplier}</span></div>
              )}
              <div className="flex justify-between font-bold text-white text-base pt-1 border-t border-white/[0.06]">
                <span>Total</span><span className="text-primary-400">₹{finalAmount.toFixed(0)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
