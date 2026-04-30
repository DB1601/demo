import { useState, useEffect } from 'react';
import { adminAPI, productAPI } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  Search, Shield, ShieldCheck, ShieldOff, ChevronRight,
  Phone, MapPin, Leaf, ChevronLeft, Star, BadgeCheck,
  ChevronDown, ChevronUp, AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function MyFarmers() {
  const navigate = useNavigate();
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [farmerProduct, setFarmerProduct] = useState({});
  const [loadingProduct, setLoadingProduct] = useState({});
  const [verifyingId, setVerifyingId] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null); // { farmer }

  useEffect(() => {
    adminAPI.getUsers('farmer')
      .then(setFarmers)
      .catch(err => toast.error(err.message || 'Failed to load farmers'))
      .finally(() => setLoading(false));
  }, []);

  const loadProduct = async (farmerId) => {
    if (farmerProduct[farmerId]) return; // already loaded
    setLoadingProduct(p => ({ ...p, [farmerId]: true }));
    try {
      const items = await productAPI.getMyProduct(farmerId);
      setFarmerProduct(p => ({ ...p, [farmerId]: items }));
    } catch {
      setFarmerProduct(p => ({ ...p, [farmerId]: [] }));
    } finally {
      setLoadingProduct(p => ({ ...p, [farmerId]: false }));
    }
  };

  const toggleExpand = (id) => {
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
      loadProduct(id);
    }
  };

  const handleVerify = async () => {
    const farmer = confirmModal;
    setConfirmModal(null);
    setVerifyingId(farmer._id);
    try {
      const res = await adminAPI.verifyFarmer(farmer._id);
      setFarmers(prev => prev.map(f =>
        f._id === farmer._id ? { ...f, isVerified: res.farmer.isVerified } : f
      ));
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message || 'Verification failed');
    } finally {
      setVerifyingId(null);
    }
  };

  const filtered = farmers.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.phone.includes(search) ||
    f.farmDetails?.farmName?.toLowerCase().includes(search.toLowerCase()) ||
    f.location?.city?.toLowerCase().includes(search.toLowerCase())
  );

  const verified = farmers.filter(f => f.isVerified).length;
  const unverified = farmers.length - verified;

  if (loading) return <LoadingSpinner message="Loading farmers..." />;

  return (
    <div className="page-content max-w-3xl mx-auto">

      {/* Header */}
      <div className="flex items-center gap-3 mb-6 animate-fade-in">
        <button onClick={() => navigate('/helper')}
          className="p-2 rounded-xl hover:bg-white/5 text-surface-400 hover:text-white transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">Manage Farmers</h1>
          <p className="text-surface-400 text-sm">Verify farmers and view their listings</p>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3 mb-6 animate-fade-in">
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold text-white">{farmers.length}</p>
          <p className="text-xs text-surface-400 mt-0.5">Total Farmers</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold text-primary-400">{verified}</p>
          <p className="text-xs text-surface-400 mt-0.5">Verified</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold text-yellow-400">{unverified}</p>
          <p className="text-xs text-surface-400 mt-0.5">Pending Verify</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-5 animate-fade-in">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, phone, farm, city..." className="input-field pl-10" />
      </div>

      {/* Farmer Cards */}
      <div className="space-y-3">
        {filtered.map((farmer, i) => {
          const isExpanded = expandedId === farmer._id;
          const product = farmerProduct[farmer._id] || [];
          const isVerifying = verifyingId === farmer._id;

          return (
            <div key={farmer._id}
              className="glass-card overflow-hidden animate-fade-in"
              style={{ animationDelay: `${i * 0.04}s` }}>

              {/* Main Row */}
              <div className="flex items-center gap-3 p-4">
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-700">
                    {farmer.avatar
                      ? <img src={farmer.avatar} alt={farmer.name} className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center text-lg font-bold text-surface-300">
                          {farmer.name[0]}
                        </div>}
                  </div>
                  {farmer.isVerified && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center">
                      <BadgeCheck className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-white text-sm">{farmer.name}</h3>
                    {farmer.isVerified
                      ? <span className="badge-green text-[9px] flex items-center gap-0.5">
                          <ShieldCheck className="w-2.5 h-2.5" /> Verified
                        </span>
                      : <span className="badge-yellow text-[9px] flex items-center gap-0.5">
                          <Shield className="w-2.5 h-2.5" /> Unverified
                        </span>}
                  </div>
                  <p className="text-xs text-surface-400 truncate">
                    {farmer.farmDetails?.farmName || 'No farm name'}
                    {farmer.location?.city && ` · ${farmer.location.city}`}
                  </p>
                  <p className="text-xs text-surface-500 mt-0.5 flex items-center gap-1">
                    <Phone className="w-2.5 h-2.5" /> {farmer.phone}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Verify Toggle Button */}
                  <button
                    onClick={() => setConfirmModal(farmer)}
                    disabled={isVerifying}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all
                      ${farmer.isVerified
                        ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
                        : 'bg-primary-500/10 border-primary-500/20 text-primary-400 hover:bg-primary-500/20'
                      } disabled:opacity-50`}>
                    {isVerifying
                      ? <span className="w-3 h-3 border border-current/30 border-t-current rounded-full animate-spin" />
                      : farmer.isVerified
                        ? <><ShieldOff className="w-3 h-3" /> Revoke</>
                        : <><ShieldCheck className="w-3 h-3" /> Verify</>}
                  </button>

                  {/* Expand toggle */}
                  <button onClick={() => toggleExpand(farmer._id)}
                    className="p-1.5 rounded-lg hover:bg-white/5 text-surface-400 hover:text-white transition-colors">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Expanded Detail Panel */}
              {isExpanded && (
                <div className="border-t border-white/[0.05] bg-surface-950/30 p-4 animate-fade-in">
                  {/* Farm Info */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4 text-xs">
                    {[
                      { label: 'Farm Name', val: farmer.farmDetails?.farmName },
                      { label: 'Farm Size', val: farmer.farmDetails?.farmSize || 'N/A' },
                      { label: 'Location', val: farmer.location?.city || 'N/A' },
                      { label: 'Rating', val: farmer.rating ? `⭐ ${farmer.rating}` : 'No ratings yet' },
                      { label: 'Crops', val: farmer.farmDetails?.crops?.join(', ') || 'N/A' },
                    ].map(({ label, val }) => (
                      <div key={label} className="bg-surface-800/50 rounded-lg p-2.5">
                        <p className="text-surface-500 mb-0.5">{label}</p>
                        <p className="text-white font-medium truncate">{val}</p>
                      </div>
                    ))}
                  </div>

                  {farmer.farmDetails?.description && (
                    <p className="text-xs text-surface-400 mb-4 italic">
                      "{farmer.farmDetails.description}"
                    </p>
                  )}

                  {/* Their Product */}
                  <div>
                    <p className="text-xs font-semibold text-surface-300 mb-2 flex items-center gap-1">
                      <Leaf className="w-3 h-3 text-primary-400" /> Active Listings
                    </p>
                    {loadingProduct[farmer._id] ? (
                      <p className="text-xs text-surface-500 py-3 text-center">Loading product...</p>
                    ) : product.length === 0 ? (
                      <div className="flex items-center justify-between py-3 px-3 rounded-xl bg-surface-800/40 border border-white/[0.04]">
                        <p className="text-xs text-surface-500">No product listed yet</p>
                        <button onClick={() => navigate('/helper/add-product')}
                          className="text-xs text-primary-400 hover:text-primary-300 font-medium transition-colors">
                          Add product →
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {product.slice(0, 4).map(p => (
                          <div key={p._id}
                            className="flex items-center gap-3 p-2.5 bg-surface-800/40 rounded-xl border border-white/[0.04]">
                            <div className="w-9 h-9 rounded-lg overflow-hidden bg-surface-700 flex-shrink-0">
                              {p.image
                                ? <img src={p.image} alt={p.cropName} className="w-full h-full object-cover" />
                                : <div className="w-full h-full flex items-center justify-center text-xs">🌾</div>}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-white">{p.cropName}</p>
                              <p className="text-[10px] text-surface-400 capitalize">{p.category} · {p.quantity} {p.unit}</p>
                            </div>
                            <span className="text-xs font-bold text-white">₹{p.pricePerKg}</span>
                            <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${
                              p.isAvailable ? 'bg-primary-500/15 text-primary-400' : 'bg-surface-700 text-surface-400'
                            }`}>
                              {p.isAvailable ? 'Live' : 'Off'}
                            </span>
                          </div>
                        ))}
                        {product.length > 4 && (
                          <p className="text-xs text-surface-500 text-center">+ {product.length - 4} more listings</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="glass-card p-12 text-center">
            <Search className="w-10 h-10 text-surface-600 mx-auto mb-3" />
            <p className="text-surface-400">No farmers found matching "{search}"</p>
          </div>
        )}
      </div>

      {/* ─── Confirm Verify/Revoke Modal ─── */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmModal(null)} />
          <div className="relative glass-card p-6 max-w-sm w-full animate-scale-in">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4
              ${confirmModal.isVerified ? 'bg-red-500/15' : 'bg-primary-500/15'}`}>
              {confirmModal.isVerified
                ? <ShieldOff className="w-7 h-7 text-red-400" />
                : <ShieldCheck className="w-7 h-7 text-primary-400" />}
            </div>

            <h3 className="text-lg font-bold text-white text-center mb-1">
              {confirmModal.isVerified ? 'Revoke Verification?' : 'Verify Farmer?'}
            </h3>
            <p className="text-sm text-surface-400 text-center mb-5">
              {confirmModal.isVerified
                ? <>Remove the <span className="text-white font-semibold">✓ Verified</span> badge from <span className="text-white">{confirmModal.name}</span>? Consumers will no longer see them as verified.</>
                : <>Grant <span className="text-white font-semibold">{confirmModal.name}</span> the <span className="text-primary-400 font-semibold">✓ Verified</span> badge? This signals to consumers that you've personally vetted this farmer.</>}
            </p>

            {!confirmModal.isVerified && (
              <div className="flex items-start gap-2 p-3 bg-yellow-500/5 border border-yellow-500/15 rounded-xl mb-4 text-xs text-yellow-400">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>Only verify farmers you've personally visited and confirmed are legitimate.</span>
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setConfirmModal(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleVerify}
                className={`flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-95
                  ${confirmModal.isVerified
                    ? 'bg-red-500 hover:bg-red-400 text-white'
                    : 'bg-primary-500 hover:bg-primary-400 text-white'}`}>
                {confirmModal.isVerified
                  ? <><ShieldOff className="w-4 h-4" /> Yes, Revoke</>
                  : <><ShieldCheck className="w-4 h-4" /> Yes, Verify</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
