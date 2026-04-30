import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productAPI, orderAPI } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { MapPin, Star, Leaf, ShoppingCart, Plus, Minus, Zap, Package, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatPrice, formatQty, calcTotal, getUnitConfig, snapQty } from '../../utils/units';


export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem, items, updateQty } = useCart();
  const { location } = useLocation();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(null); // set after product loads
  const [fee, setFee] = useState(null);


  useEffect(() => {
    productAPI.getById(id)
      .then(p => {
        setProduct(p);
        const cfg = getUnitConfig(p.unit);
        setQty(p.minOrder || cfg.minOrder);
      })
      .catch(() => toast.error('Product not found'))
      .finally(() => setLoading(false));
  }, [id]);


  useEffect(() => {
    if (product && location) {
      const fromCoords = [location.lng, location.lat];
      const toCoords = product.location?.coordinates || fromCoords;
      const orderAmount = calcTotal(qty, product.unit, product.pricePerKg);
      orderAPI.calculateFee({ fromCoords, toCoords, orderAmount })
        .then(setFee).catch(() => {});
    }
  }, [product, location, qty]);


  const inCart = items.find((i) => i.productId === id);

  if (loading) return <LoadingSpinner />;
  if (!product) return <div className="page-content text-center text-surface-400 py-20">Product not found</div>;

  const handleAddToCart = () => {
    addItem(product, qty);
    toast.success(`${formatQty(qty, product.unit)} of ${product.cropName} added to cart!`, { icon: '🛒' });
  };


  const freshDays = Math.floor((Date.now() - new Date(product.harvestDate)) / 86400000);

  return (
    <div className="page-content max-w-4xl">
      <button onClick={() => navigate(-1)} className="btn-ghost mb-4 pl-0">← Back</button>

      <div className="glass-card overflow-hidden animate-fade-in">
        <div className="grid md:grid-cols-2 gap-0">
          {/* Image */}
          <div className="h-72 md:h-auto relative">
            {product.image ? (
              <img src={product.image} alt={product.cropName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-surface-800 flex items-center justify-center text-7xl">🌾</div>
            )}
            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              {product.isOrganic && <span className="badge-green"><Leaf className="w-3 h-3" /> Organic</span>}
              {['community', 'both'].includes(product.orderType) && (
                <span className="badge-purple"><Zap className="w-3 h-3" /> Community Available</span>
              )}
            </div>
          </div>

          {/* Details */}
          <div className="p-6 space-y-4">
            <div>
              <p className="text-xs text-surface-500 uppercase font-semibold tracking-wider capitalize">{product.category}</p>
              <h1 className="text-2xl font-bold text-white mt-1">{product.cropName}</h1>
              <p className="text-surface-400 text-sm mt-2 leading-relaxed">{product.description}</p>
            </div>

            {/* Farmer */}
            <div className="flex items-center gap-3 p-3 bg-surface-800/50 rounded-xl">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-surface-700 flex-shrink-0">
                {product.farmer?.avatar ? (
                  <img src={product.farmer.avatar} alt={product.farmer.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-surface-400 font-bold">
                    {product.farmer?.name?.[0]}
                  </div>
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">{product.farmer?.name}</p>
                <p className="text-xs text-surface-400">{product.farmer?.farmDetails?.farmName}</p>
              </div>
              <div className="text-right">
                {product.farmer?.rating && (
                  <div className="flex items-center gap-1 text-yellow-400 text-sm">
                    <Star className="w-3.5 h-3.5 fill-yellow-400" /> {product.farmer.rating}
                  </div>
                )}
                {product.farmer?.location?.city && (
                  <div className="flex items-center gap-1 text-xs text-surface-400 mt-0.5">
                    <MapPin className="w-3 h-3" /> {product.farmer.location.city}
                  </div>
                )}
              </div>
            </div>

            {/* Freshness & Stock */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-surface-800/50 rounded-xl">
                <div className="flex items-center gap-1.5 text-primary-400 text-sm mb-1">
                  <Calendar className="w-3.5 h-3.5" /> Freshness
                </div>
                <p className="text-white font-semibold text-sm">{freshDays === 0 ? 'Today' : `${freshDays}d ago`}</p>
              </div>
              <div className="p-3 bg-surface-800/50 rounded-xl">
                <div className="flex items-center gap-1.5 text-accent-400 text-sm mb-1">
                  <Package className="w-3.5 h-3.5" /> Available
                </div>
                <p className="text-white font-semibold text-sm">{formatQty(product.quantity, product.unit)}</p>
              </div>
            </div>

            {/* Price */}
            <div className="flex items-end justify-between">
              <div>
                <span className="text-3xl font-bold text-white">₹{product.pricePerKg}</span>
                <span className="text-surface-400 text-sm">/{getUnitConfig(product.unit).displayUnit || getUnitConfig(product.unit).label}</span>
                {product.communityPrice && product.orderType !== 'normal' && (
                  <p className="text-purple-400 text-xs mt-1">
                    Bulk price: {formatPrice(product.communityPrice, product.unit)}
                  </p>
                )}
              </div>
              {fee && (
                <div className="text-right text-xs text-surface-400">
                  <p>Delivery: {fee.isFree ? <span className="text-primary-400">FREE</span> : `₹${fee.fee}`}</p>
                  <p className="text-surface-500">{fee.breakdown?.distanceKm} km away</p>
                </div>
              )}
            </div>

            {product && qty !== null && (() => {
              const cfg = getUnitConfig(product.unit);
              return (
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-3 bg-surface-800 rounded-xl p-1 border border-white/[0.06]">
                    <button onClick={() => setQty(q => Math.max(product.minOrder || cfg.minOrder, parseFloat((q - cfg.step).toFixed(2))))}
                      className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors">
                      <Minus className="w-4 h-4 text-surface-300" />
                    </button>
                    <span className="text-white font-bold min-w-[4rem] text-center">{qty} {cfg.label}</span>
                    <button onClick={() => setQty(q => Math.min(product.quantity, parseFloat((q + cfg.step).toFixed(2))))}
                      className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors">
                      <Plus className="w-4 h-4 text-surface-300" />
                    </button>
                  </div>
                  <div className="text-surface-400 text-sm">
                    = <span className="text-white font-bold">₹{calcTotal(qty, product.unit, product.pricePerKg).toFixed(0)}</span>
                  </div>
                </div>
              );
            })()}

            <button onClick={handleAddToCart} disabled={!product.isAvailable || product.quantity <= 0}
              className="btn-primary w-full py-3 text-base">
              <ShoppingCart className="w-5 h-5" />
              {inCart ? 'Add More to Cart' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
