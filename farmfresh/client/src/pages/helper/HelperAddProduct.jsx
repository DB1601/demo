import { useState, useEffect } from 'react';
import { adminAPI, productAPI } from '../../services/api';
import { uploadAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight, ChevronLeft, Search, User, ImagePlus,
  Leaf, Package, Tag, Users, CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = ['vegetables', 'fruits', 'grains', 'dairy', 'spices', 'herbs', 'pulses', 'nuts', 'other'];
const UNITS = ['kg', 'g', 'litre', 'dozen', 'piece', 'bundle'];

const STEPS = ['Select Farmer', 'Product Details', 'Pricing & Stock', 'Review'];

const EMPTY_FORM = {
  cropName: '', category: 'vegetables', description: '', unit: 'kg',
  pricePerKg: '', quantity: '', minOrder: 0.5, isOrganic: false,
  orderType: 'normal', communityPrice: '', communityTarget: '',
  harvestDate: new Date().toISOString().split('T')[0], image: '',
};

export default function HelperAddProduct() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [farmers, setFarmers] = useState([]);
  const [loadingFarmers, setLoadingFarmers] = useState(true);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    adminAPI.getUsers('farmer')
      .then(setFarmers)
      .catch(() => toast.error('Failed to load farmers'))
      .finally(() => setLoadingFarmers(false));
  }, []);

  const set = (field, val) => setForm(f => ({ ...f, [field]: val }));

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadAPI.upload(file);
      set('image', url);
      toast.success('Image uploaded!');
    } catch { toast.error('Image upload failed'); }
    finally { setUploading(false); }
  };

  const handleSubmit = async () => {
    if (!selectedFarmer) return toast.error('Select a farmer first');
    if (!form.cropName || !form.pricePerKg || !form.quantity) {
      return toast.error('Fill all required fields');
    }
    setSubmitting(true);
    try {
      await productAPI.create({
        ...form,
        farmer: selectedFarmer._id,
        pricePerKg: parseFloat(form.pricePerKg),
        quantity: parseFloat(form.quantity),
        minOrder: parseFloat(form.minOrder),
        communityPrice: form.communityPrice ? parseFloat(form.communityPrice) : 0,
        communityTarget: form.communityTarget ? parseFloat(form.communityTarget) : 0,
        location: selectedFarmer.location,
      });
      setDone(true);
      toast.success(`${form.cropName} listed for ${selectedFarmer.name}! 🎉`);
    } catch (err) {
      toast.error(err.message || 'Failed to add product');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredFarmers = farmers.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.phone.includes(search) ||
    f.farmDetails?.farmName?.toLowerCase().includes(search.toLowerCase())
  );

  if (done) {
    return (
      <div className="page-content max-w-md mx-auto">
        <div className="glass-card p-12 text-center animate-scale-in">
          <CheckCircle2 className="w-16 h-16 text-primary-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Product Listed!</h2>
          <p className="text-surface-400 mb-2">
            <span className="text-primary-400 font-semibold">{form.cropName}</span> has been added
            for <span className="text-white font-semibold">{selectedFarmer?.name}</span>
          </p>
          <p className="text-surface-500 text-sm mb-6">The product is now live on the marketplace</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => { setForm(EMPTY_FORM); setSelectedFarmer(null); setStep(0); setDone(false); }}
              className="btn-primary">Add Another</button>
            <button onClick={() => navigate('/helper')} className="btn-secondary">Dashboard</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 animate-fade-in">
        <button onClick={() => navigate('/helper')} className="p-2 rounded-xl hover:bg-white/5 text-surface-400 hover:text-white transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">Add Product for Farmer</h1>
          <p className="text-surface-400 text-sm">List product on the marketplace on behalf of a farmer</p>
        </div>
      </div>

      {/* Step Progress */}
      <div className="flex items-center gap-2 mb-8 animate-fade-in">
        {STEPS.map((s, i) => (
          <div key={i} className="flex items-center gap-2 flex-1">
            <div className={`flex items-center gap-2 ${i <= step ? 'text-primary-400' : 'text-surface-600'}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all
                ${i < step ? 'bg-primary-500 border-primary-500 text-white' :
                  i === step ? 'border-primary-500 text-primary-400' :
                  'border-surface-700 text-surface-600'}`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className="text-xs font-medium hidden sm:block">{s}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-px ${i < step ? 'bg-primary-500/50' : 'bg-surface-800'}`} />
            )}
          </div>
        ))}
      </div>

      {/* ─── Step 0: Select Farmer ─── */}
      {step === 0 && (
        <div className="glass-card p-6 animate-fade-in">
          <h3 className="font-bold text-white mb-4 flex items-center gap-2">
            <User className="w-4 h-4 text-primary-400" /> Choose Farmer
          </h3>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, phone, or farm..." className="input-field pl-10" />
          </div>
          {loadingFarmers ? <LoadingSpinner /> : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {filteredFarmers.map(farmer => (
                <button key={farmer._id} onClick={() => setSelectedFarmer(farmer)}
                  className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border transition-all
                    ${selectedFarmer?._id === farmer._id
                      ? 'border-primary-500/50 bg-primary-500/10'
                      : 'border-white/[0.04] hover:border-white/10 hover:bg-white/[0.02]'}`}>
                  <div className="w-10 h-10 rounded-xl overflow-hidden bg-surface-800 flex-shrink-0">
                    {farmer.avatar
                      ? <img src={farmer.avatar} alt={farmer.name} className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center text-surface-400 font-bold">{farmer.name[0]}</div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white">{farmer.name}</p>
                    <p className="text-xs text-surface-400">{farmer.farmDetails?.farmName || 'No farm name'} · {farmer.phone}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    {farmer.isVerified && <span className="badge-green text-[9px]">✓ Verified</span>}
                    {selectedFarmer?._id === farmer._id && (
                      <CheckCircle2 className="w-4 h-4 text-primary-400" />
                    )}
                  </div>
                </button>
              ))}
              {filteredFarmers.length === 0 && (
                <p className="text-center text-surface-500 py-8">No farmers found</p>
              )}
            </div>
          )}
          <button onClick={() => { if (!selectedFarmer) return toast.error('Select a farmer first'); setStep(1); }}
            className="btn-primary w-full mt-5">
            Continue <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ─── Step 1: Product Details ─── */}
      {step === 1 && (
        <div className="glass-card p-6 animate-fade-in space-y-4">
          <h3 className="font-bold text-white flex items-center gap-2 mb-2">
            <Leaf className="w-4 h-4 text-primary-400" /> Product Details
            <span className="ml-auto text-xs text-surface-400">for <span className="text-primary-400">{selectedFarmer?.name}</span></span>
          </h3>

          {/* Image */}
          <div className="form-group">
            <label className="form-label">Product Image</label>
            <label className={`flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed cursor-pointer transition-all
              ${form.image ? 'border-primary-500/40' : 'border-white/[0.08] hover:border-white/20'}`}>
              {form.image ? (
                <img src={form.image} alt="preview" className="h-full w-full object-cover rounded-xl" />
              ) : uploading ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-6 h-6 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
                  <p className="text-xs text-surface-400">Uploading...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-surface-500">
                  <ImagePlus className="w-8 h-8" />
                  <p className="text-xs">Click to upload image</p>
                </div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
            </label>
            <p className="text-xs text-surface-500 mt-1">Or paste an image URL:</p>
            <input type="url" value={form.image} onChange={e => set('image', e.target.value)}
              placeholder="https://images.unsplash.com/..." className="input-field mt-1 text-xs" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-group col-span-2">
              <label className="form-label">Crop Name *</label>
              <input value={form.cropName} onChange={e => set('cropName', e.target.value)}
                placeholder="e.g. Fresh Tomatoes" className="input-field" required />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select value={form.category} onChange={e => set('category', e.target.value)} className="select-field capitalize">
                {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Unit</label>
              <select value={form.unit} onChange={e => set('unit', e.target.value)} className="select-field">
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={3} placeholder="Describe the product, farming methods, quality..." className="textarea-field" />
          </div>

          <div className="form-group">
            <label className="form-label">Harvest Date</label>
            <input type="date" value={form.harvestDate} onChange={e => set('harvestDate', e.target.value)}
              className="input-field" />
          </div>

          <label className="flex items-center gap-3 p-3 bg-surface-800/50 rounded-xl cursor-pointer">
            <div onClick={() => set('isOrganic', !form.isOrganic)}
              className={`w-10 h-5 rounded-full transition-all relative ${form.isOrganic ? 'bg-primary-500' : 'bg-surface-700'}`}>
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.isOrganic ? 'right-0.5' : 'left-0.5'}`} />
            </div>
            <div>
              <p className="text-sm font-medium text-white">Organic Certified</p>
              <p className="text-xs text-surface-500">Mark if grown without synthetic pesticides</p>
            </div>
          </label>

          <div className="flex gap-3">
            <button onClick={() => setStep(0)} className="btn-secondary flex-1">Back</button>
            <button onClick={() => { if (!form.cropName) return toast.error('Enter crop name'); setStep(2); }}
              className="btn-primary flex-1">
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ─── Step 2: Pricing & Stock ─── */}
      {step === 2 && (
        <div className="glass-card p-6 animate-fade-in space-y-5">
          <h3 className="font-bold text-white flex items-center gap-2 mb-2">
            <Tag className="w-4 h-4 text-accent-400" /> Pricing & Stock
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Price per {form.unit} (₹) *</label>
              <input type="number" value={form.pricePerKg} onChange={e => set('pricePerKg', e.target.value)}
                placeholder="e.g. 35" className="input-field" min="0" step="0.5" />
            </div>
            <div className="form-group">
              <label className="form-label">Available Stock ({form.unit}) *</label>
              <input type="number" value={form.quantity} onChange={e => set('quantity', e.target.value)}
                placeholder="e.g. 100" className="input-field" min="0" step="0.5" />
            </div>
            <div className="form-group col-span-2">
              <label className="form-label">Minimum Order ({form.unit})</label>
              <input type="number" value={form.minOrder} onChange={e => set('minOrder', e.target.value)}
                placeholder="0.5" className="input-field" min="0.1" step="0.1" />
            </div>
          </div>

          {/* Order Type */}
          <div className="form-group">
            <label className="form-label">Order Type</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: 'normal', label: '🛒 Normal', desc: 'Individual orders only' },
                { val: 'community', label: '⚡ Community', desc: 'Bulk group orders only' },
                { val: 'both', label: '✨ Both', desc: 'Supports both modes' },
              ].map(({ val, label, desc }) => (
                <button key={val} type="button" onClick={() => set('orderType', val)}
                  className={`p-3 rounded-xl border text-left transition-all ${form.orderType === val
                    ? 'border-primary-500/50 bg-primary-500/10' : 'border-white/[0.06] hover:border-white/10'}`}>
                  <p className="text-sm font-semibold text-white">{label}</p>
                  <p className="text-[10px] text-surface-500 mt-0.5">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Community Pricing */}
          {(form.orderType === 'community' || form.orderType === 'both') && (
            <div className="p-4 bg-purple-500/5 border border-purple-500/15 rounded-xl space-y-3">
              <p className="text-sm font-semibold text-purple-400 flex items-center gap-2">
                <Users className="w-3.5 h-3.5" /> Community Pricing
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="form-group">
                  <label className="form-label">Bulk Price (₹/{form.unit})</label>
                  <input type="number" value={form.communityPrice} onChange={e => set('communityPrice', e.target.value)}
                    placeholder="Lower bulk price" className="input-field" min="0" step="0.5" />
                  {form.pricePerKg && form.communityPrice && (
                    <p className="text-[10px] text-primary-400 mt-1">
                      Save ₹{(form.pricePerKg - form.communityPrice).toFixed(1)}/{form.unit}
                    </p>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Target Quantity ({form.unit})</label>
                  <input type="number" value={form.communityTarget} onChange={e => set('communityTarget', e.target.value)}
                    placeholder="Min quantity to unlock" className="input-field" min="1" step="1" />
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="btn-secondary flex-1">Back</button>
            <button onClick={() => { if (!form.pricePerKg || !form.quantity) return toast.error('Enter price and stock'); setStep(3); }}
              className="btn-primary flex-1">
              Review <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ─── Step 3: Review & Submit ─── */}
      {step === 3 && (
        <div className="glass-card p-6 animate-fade-in">
          <h3 className="font-bold text-white mb-5 flex items-center gap-2">
            <Package className="w-4 h-4 text-accent-400" /> Review Listing
          </h3>

          {/* Preview card */}
          <div className="flex gap-4 p-4 bg-surface-800/50 rounded-xl mb-5">
            <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface-700 flex-shrink-0">
              {form.image
                ? <img src={form.image} alt={form.cropName} className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-3xl">🌾</div>}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h4 className="font-bold text-white">{form.cropName || 'Untitled'}</h4>
                {form.isOrganic && <span className="badge-green text-[9px]">Organic</span>}
                {form.orderType !== 'normal' && <span className="badge-purple text-[9px]">{form.orderType}</span>}
              </div>
              <p className="text-xs text-surface-400 capitalize mb-2">{form.category}</p>
              <div className="flex items-center gap-3 flex-wrap text-sm">
                <span className="text-white font-bold">₹{form.pricePerKg}/{form.unit}</span>
                <span className="text-surface-400">{form.quantity} {form.unit} available</span>
                {form.communityPrice && <span className="text-purple-400 text-xs">Bulk: ₹{form.communityPrice}</span>}
              </div>
            </div>
          </div>

          {/* Farmer info */}
          <div className="flex items-center gap-3 p-3 bg-primary-500/5 border border-primary-500/15 rounded-xl mb-5">
            <div className="w-9 h-9 rounded-lg overflow-hidden bg-surface-700 flex-shrink-0">
              {selectedFarmer?.avatar
                ? <img src={selectedFarmer.avatar} alt={selectedFarmer.name} className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-sm font-bold text-surface-400">{selectedFarmer?.name?.[0]}</div>}
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Listed for: {selectedFarmer?.name}</p>
              <p className="text-xs text-surface-400">{selectedFarmer?.farmDetails?.farmName} · {selectedFarmer?.phone}</p>
            </div>
          </div>

          {/* Details table */}
          <div className="space-y-2 mb-6">
            {[
              ['Crop', form.cropName],
              ['Category', form.category],
              ['Price', `₹${form.pricePerKg}/${form.unit}`],
              ['Stock', `${form.quantity} ${form.unit}`],
              ['Min Order', `${form.minOrder} ${form.unit}`],
              ['Organic', form.isOrganic ? 'Yes ✓' : 'No'],
              ['Order Type', form.orderType],
              form.communityPrice && ['Community Price', `₹${form.communityPrice}/${form.unit}`],
              form.communityTarget && ['Community Target', `${form.communityTarget} ${form.unit}`],
            ].filter(Boolean).map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm py-1.5 border-b border-white/[0.04]">
                <span className="text-surface-400">{k}</span>
                <span className="text-white capitalize">{v}</span>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(2)} className="btn-secondary flex-1">Back</button>
            <button onClick={handleSubmit} disabled={submitting} className="btn-primary flex-1">
              {submitting
                ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Listing...</span>
                : '🚀 List Product'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
