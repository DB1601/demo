import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { orderAPI } from '../../services/api';
import { useLocation } from '../../context/LocationContext';
import { ShoppingCart, Plus, Minus, Trash2, ArrowRight, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatPrice, calcTotal, formatQty, getUnitConfig } from '../../utils/units';


export default function Cart() {
  const { items, updateQty, removeItem, clearCart, totalAmount } = useCart();
  const { location } = useLocation();
  const navigate = useNavigate();
  const [fee, setFee] = useState({ fee: 30, breakdown: { baseFee: 20, distanceFee: 10, distanceKm: 1.5 }, isFree: false });
  const [calcLoading, setCalcLoading] = useState(false);

  useEffect(() => {
    if (location && items.length > 0) {
      setCalcLoading(true);
      const fromCoords = [location.lng, location.lat];
      // Use first farmer's location as pickup
      orderAPI.calculateFee({ fromCoords, toCoords: fromCoords, orderAmount: totalAmount })
        .then(setFee).catch(() => {}).finally(() => setCalcLoading(false));
    }
  }, [location, totalAmount]);

  if (items.length === 0) {
    return (
      <div className="page-content max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-8">Your Cart</h1>
        <div className="glass-card p-16 text-center animate-fade-in">
          <ShoppingCart className="w-16 h-16 text-surface-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Cart is empty</h3>
          <p className="text-surface-400 mb-6">Add fresh product from the marketplace</p>
          <Link to="/marketplace" className="btn-primary">Browse Marketplace</Link>
        </div>
      </div>
    );
  }

  const finalAmount = fee.isFree ? totalAmount : totalAmount + fee.fee;

  return (
    <div className="page-content max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-6 animate-fade-in">Your Cart</h1>

      <div className="space-y-3 mb-6">
        {items.map((item, i) => (
          <div key={item.productId} className="glass-card p-4 flex items-center gap-4 animate-fade-in"
            style={{ animationDelay: `${i * 0.05}s` }}>
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-surface-800 flex-shrink-0">
              {item.image ? (
                <img src={item.image} alt={item.cropName} className="w-full h-full object-cover" />
              ) : <div className="w-full h-full flex items-center justify-center text-2xl">🌾</div>}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-white text-sm">{item.cropName}</h3>
              <p className="text-xs text-surface-400">{item.farmerName} · {formatPrice(item.pricePerKg, item.unit)}</p>
              <p className="text-primary-400 text-sm font-bold mt-0.5">₹{calcTotal(item.quantity, item.unit, item.pricePerKg).toFixed(0)}</p>
            </div>
            <div className="flex items-center gap-2">
              {(() => {
                const cfg = getUnitConfig(item.unit);
                return (
                  <>
                    <button onClick={() => updateQty(item.productId, Math.max(item.minOrder || cfg.minOrder, parseFloat((item.quantity - cfg.step).toFixed(2))))}
                      className="w-8 h-8 rounded-lg bg-surface-800 hover:bg-surface-700 flex items-center justify-center transition-colors">
                      <Minus className="w-3.5 h-3.5 text-surface-300" />
                    </button>
                    <span className="text-white font-medium text-sm w-14 text-center">{formatQty(item.quantity, item.unit)}</span>
                    <button onClick={() => updateQty(item.productId, Math.min(item.maxQty || 999, parseFloat((item.quantity + cfg.step).toFixed(2))))}
                      className="w-8 h-8 rounded-lg bg-surface-800 hover:bg-surface-700 flex items-center justify-center transition-colors">
                      <Plus className="w-3.5 h-3.5 text-surface-300" />
                    </button>
                  </>
                );
              })()}
            </div>
            <button onClick={() => removeItem(item.productId)}
              className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Order Summary */}
      <div className="glass-card p-5 animate-fade-in">
        <h3 className="font-bold text-white mb-4">Order Summary</h3>
        <div className="space-y-2 text-sm mb-4">
          <div className="flex justify-between text-surface-300">
            <span>Subtotal ({items.length} items)</span>
            <span>₹{totalAmount.toFixed(0)}</span>
          </div>
          <div className="flex justify-between text-surface-300">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              Delivery fee
              {fee.breakdown?.distanceKm && <span className="text-surface-500">({fee.breakdown.distanceKm} km)</span>}
            </span>
            {calcLoading ? (
              <span className="text-surface-500 text-xs">Calculating...</span>
            ) : fee.isFree ? (
              <span className="text-primary-400 font-semibold">FREE</span>
            ) : (
              <span>₹{fee.fee}</span>
            )}
          </div>
          {!fee.isFree && fee.breakdown && (
            <div className="text-[11px] text-surface-600 pl-4 space-y-0.5">
              <div>Base: ₹{fee.breakdown.baseFee}</div>
              {fee.breakdown.distanceFee > 0 && <div>Distance: ₹{fee.breakdown.distanceFee.toFixed(0)}</div>}
              {fee.breakdown.surgeFee > 0 && <div>Surge: ₹{fee.breakdown.surgeFee.toFixed(0)}</div>}
            </div>
          )}
          <div className="border-t border-white/[0.06] pt-2 flex justify-between font-bold text-white text-base">
            <span>Total</span>
            <span className="text-primary-400">₹{finalAmount.toFixed(0)}</span>
          </div>
        </div>

        <button onClick={() => navigate('/checkout')} className="btn-primary w-full py-3 text-base">
          Proceed to Checkout <ArrowRight className="w-4 h-4" />
        </button>
        <button onClick={clearCart} className="btn-ghost w-full mt-2 text-sm text-red-400 hover:text-red-300">
          <Trash2 className="w-3.5 h-3.5" /> Clear cart
        </button>
      </div>
    </div>
  );
}
