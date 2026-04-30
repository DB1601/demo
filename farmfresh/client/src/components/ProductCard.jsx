import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { ShoppingCart, Plus, MapPin, Star, Leaf, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatPrice, formatQty, snapQty, getUnitConfig } from '../utils/units';


export default function ProductCard({ product }) {
  const { addItem, items } = useCart();
  const inCart = items.find((i) => i.productId === product._id);

  const handleAdd = (e) => {
    e.preventDefault();
    const cfg = getUnitConfig(product.unit);
    addItem(product, product.minOrder || cfg.minOrder);
    toast.success(`${product.cropName} added to cart!`, { icon: '🛒' });
  };


  const isLowStock = product.quantity > 0 && product.quantity <= 10;
  const hasCommunity = ['community', 'both'].includes(product.orderType);

  return (
    <Link to={`/product/${product._id}`} className="glass-card-hover flex flex-col overflow-hidden group h-full">
      {/* Image */}
      <div className="relative h-40 overflow-hidden bg-surface-800 flex-shrink-0">
        {product.image ? (
          <img src={product.image} alt={product.cropName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl bg-surface-800">🌾</div>
        )}
        {/* Dark gradient at bottom for readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />

        {/* Badges overlay */}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1 z-10">
          {product.isOrganic && (
            <span className="flex items-center gap-1 bg-black/80 backdrop-blur-sm text-green-400 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-green-500/30">
              <Leaf className="w-2.5 h-2.5" /> Organic
            </span>
          )}
          {hasCommunity && (
            <span className="flex items-center gap-1 bg-black/80 backdrop-blur-sm text-purple-400 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-purple-500/30">
              <Zap className="w-2.5 h-2.5" /> Community
            </span>
          )}
          {isLowStock && (
            <span className="badge-yellow text-[10px] py-0.5">Low Stock</span>
          )}
        </div>
        {/* Distance badge */}
        {product.distanceKm !== undefined && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold px-2 py-1 rounded-lg z-10">
            <MapPin className="w-2.5 h-2.5 text-primary-400" />
            {product.distanceKm} km
          </div>
        )}
      </div>

      {/* Content — flex-1 makes this fill remaining space */}
      <div className="p-4 flex flex-col flex-1">
        {/* Category */}
        <p className="text-[10px] text-surface-500 uppercase font-semibold tracking-wide mb-0.5 capitalize">
          {product.category}
        </p>
        <h3 className="font-bold text-white text-base mb-1 leading-tight group-hover:text-primary-300 transition-colors line-clamp-1">
          {product.cropName}
        </h3>
        <p className="text-xs text-surface-400 line-clamp-2 mb-3 leading-relaxed flex-1">{product.description}</p>

        {/* Farmer info */}
        <div className="flex items-center gap-2 mb-3 pb-3 border-b border-white/[0.05]">
          <div className="w-6 h-6 rounded-full overflow-hidden bg-surface-700 flex-shrink-0">
            {product.farmer?.avatar ? (
              <img src={product.farmer.avatar} alt={product.farmer.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[10px] text-surface-400 font-bold">
                {product.farmer?.name?.[0]}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-surface-300 font-medium truncate">{product.farmer?.name}</p>
            {product.farmer?.isVerified && <span className="text-[9px] text-primary-400">✓ Verified</span>}
          </div>
          {product.farmer?.rating && (
            <div className="flex items-center gap-0.5 text-[10px] text-yellow-400 flex-shrink-0">
              <Star className="w-2.5 h-2.5 fill-yellow-400" /> {product.farmer.rating}
            </div>
          )}
        </div>

        {/* Price + Add to cart */}
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xl font-bold text-white">₹{product.pricePerKg}</span>
            <span className="text-xs text-surface-500">/{getUnitConfig(product.unit).displayUnit || getUnitConfig(product.unit).label}</span>
            {hasCommunity && product.communityPrice && (
              <div className="text-[10px] text-purple-400 mt-0.5">
                Bulk: {formatPrice(product.communityPrice, product.unit)}
              </div>
            )}
          </div>
          <button onClick={handleAdd}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all active:scale-95 ${
              inCart
                ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
                : 'bg-primary-500 hover:bg-primary-400 text-white shadow-lg shadow-primary-500/20'
            }`}>
            <Plus className="w-3.5 h-3.5" />
            {inCart ? 'In Cart' : 'Add'}
          </button>
        </div>

        {/* Stock indicator */}
        <div className="mt-2.5">
          <div className="flex justify-between text-[10px] text-surface-500 mb-1">
            <span>{formatQty(product.quantity, product.unit)} available</span>
            {product.soldQuantity > 0 && <span>{formatQty(product.soldQuantity, product.unit)} sold</span>}
          </div>
          <div className="w-full bg-surface-800 rounded-full h-1">
            <div className="bg-primary-500/60 h-1 rounded-full transition-all"
              style={{ width: `${Math.min(100, (product.soldQuantity / (product.soldQuantity + product.quantity)) * 100)}%` }} />
          </div>
        </div>
      </div>
    </Link>
  );
}

