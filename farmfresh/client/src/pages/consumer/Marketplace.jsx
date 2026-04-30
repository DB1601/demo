import { useState, useEffect, useCallback } from 'react';
import { productAPI } from '../../services/api';
import { useLocation } from '../../context/LocationContext';
import ProductCard from '../../components/ProductCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Search, Leaf, MapPin, SlidersHorizontal, RefreshCw, Zap } from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { value: 'all', label: 'All', icon: '🛒' },
  { value: 'vegetables', label: 'Vegetables', icon: '🥬' },
  { value: 'fruits', label: 'Fruits', icon: '🍎' },
  { value: 'grains', label: 'Grains', icon: '🌾' },
  { value: 'dairy', label: 'Dairy', icon: '🥛' },
  { value: 'spices', label: 'Spices', icon: '🌶️' },
  { value: 'herbs', label: 'Herbs', icon: '🌿' },
  { value: 'pulses', label: 'Pulses', icon: '🫘' },
];

export default function Marketplace() {
  const { location } = useLocation();
  const [product, setProduct] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('');
  const [organic, setOrganic] = useState(false);
  const [community, setCommunity] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'all') params.set('category', category);
      if (sort) params.set('sort', sort);
      if (organic) params.set('organic', 'true');
      if (community) params.set('orderType', 'community');
      if (search) params.set('search', search);
      // Pass GPS coords for radius filter + distance labels
      if (location) {
        params.set('lat', location.lat);
        params.set('lng', location.lng);
        params.set('radius', '5');
      }
      setProduct(await productAPI.getAll(params.toString()));
    } catch (err) {
      toast.error('Failed to load product');
    } finally {
      setLoading(false);
    }
  }, [category, sort, organic, community, location?.lat, location?.lng]);

  useEffect(() => { loadProduct(); }, [loadProduct]);

  const handleSearch = (e) => { e.preventDefault(); loadProduct(); };

  return (
    <div className="page-content">
      {/* Hero */}
      <div className="glass-card p-6 sm:p-8 mb-6 animate-fade-in overflow-hidden relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-500/5 to-transparent" />
        <div className="relative">
          <div className="flex items-center gap-2 text-xs text-primary-400 font-semibold mb-2">
            <MapPin className="w-3.5 h-3.5" />
            {location ? `Showing fresh product near you` : 'Getting your location...'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1">
            Fresh from <span className="gradient-text">Farm to Table</span> 🌾
          </h1>
          <p className="text-surface-400 text-sm mb-5">Direct from local farmers. No middlemen, better prices.</p>
          <form onSubmit={handleSearch} className="flex gap-2 max-w-lg">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tomatoes, mangoes..." className="input-field pl-9" />
            </div>
            <button type="submit" className="btn-primary px-4">Search</button>
            <button type="button" onClick={loadProduct} className="btn-secondary px-3" title="Refresh">
              <RefreshCw className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6 animate-fade-in">
        {CATEGORIES.map((c) => (
          <button key={c.value} onClick={() => setCategory(c.value)}
            className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
              category === c.value
                ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
                : 'bg-surface-800 text-surface-400 border border-white/[0.06] hover:border-white/15 hover:text-white'
            }`}>
            {c.icon} {c.label}
          </button>
        ))}
        <button onClick={() => setOrganic(!organic)}
          className={`px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition-all ${
            organic ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30' : 'bg-surface-800 text-surface-400 border border-white/[0.06] hover:border-white/15 hover:text-white'
          }`}>
          <Leaf className="w-3.5 h-3.5" /> Organic
        </button>
        <button onClick={() => setCommunity(!community)}
          className={`px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition-all ${
            community ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' : 'bg-surface-800 text-surface-400 border border-white/[0.06] hover:border-white/15 hover:text-white'
          }`}>
          <Zap className="w-3.5 h-3.5" /> Community
        </button>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="select-field w-auto text-sm py-2 px-3">
          <option value="">Sort: Latest</option>
          <option value="price_low">Price: Low → High</option>
          <option value="price_high">Price: High → Low</option>
          <option value="freshest">Freshest First</option>
          <option value="popular">Most Popular</option>
        </select>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner message="Finding fresh product near you..." />
      ) : product.length === 0 ? (
        <div className="glass-card p-16 text-center animate-fade-in">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-xl font-bold text-white mb-2">No product found nearby</h3>
          <p className="text-surface-400 text-sm">Try adjusting your filters or check back later as more farmers join.</p>
          <button onClick={() => { setCategory('all'); setOrganic(false); setCommunity(false); setSearch(''); }}
            className="btn-secondary mt-4">Clear Filters</button>
        </div>
      ) : (
        <>
          <p className="text-sm text-surface-400 mb-4">{product.length} items found near you</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
            {product.map((p, i) => (
              <div key={p._id} className="animate-fade-in h-full" style={{ animationDelay: `${i * 0.04}s` }}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
