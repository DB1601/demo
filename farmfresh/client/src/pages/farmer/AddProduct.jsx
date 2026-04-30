import { useState, useEffect } from 'react';
import { productAPI, uploadAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Plus, Pencil, Trash2, Eye, EyeOff, ImagePlus, X, Leaf, Package } from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = ['vegetables', 'fruits', 'grains', 'dairy', 'spices', 'herbs', 'pulses', 'nuts', 'other'];
const UNITS = ['kg', 'g', 'litre', 'dozen', 'piece', 'bundle'];

const emptyForm = {
  cropName: '', category: 'vegetables', description: '', pricePerKg: '', quantity: '',
  unit: 'kg', minOrder: 0.5, isOrganic: false, harvestDate: new Date().toISOString().split('T')[0],
  image: '', orderType: 'normal', communityPrice: '', communityTarget: '',
};

export default function AddProduct() {
  const { user } = useAuth();
  const [product, setProduct] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState('list');

  useEffect(() => { loadProduct(); }, []);

  const loadProduct = async () => {
    try { setProduct(await productAPI.getMyProduct()); }
    catch { toast.error('Failed to load product'); }
    finally { setLoading(false); }
  };

  const startEdit = (p) => {
    setEditing(p._id);
    setForm({
      cropName: p.cropName, category: p.category, description: p.description,
      pricePerKg: p.pricePerKg, quantity: p.quantity, unit: p.unit || 'kg',
      minOrder: p.minOrder, isOrganic: p.isOrganic, harvestDate: p.harvestDate?.split('T')[0] || '',
      image: p.image || '', orderType: p.orderType || 'normal',
      communityPrice: p.communityPrice || '', communityTarget: p.communityTarget || '',
    });
    setTab('form');
    setShowForm(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadAPI.upload(file);
      setForm((f) => ({ ...f, image: url }));
      toast.success('Image uploaded!');
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...form,
        pricePerKg: parseFloat(form.pricePerKg),
        quantity: parseFloat(form.quantity),
        location: { type: 'Point', coordinates: user.location?.coordinates || [0, 0], city: user.location?.city, address: user.location?.address, pincode: user.location?.pincode },
        communityPrice: form.communityPrice ? parseFloat(form.communityPrice) : undefined,
        communityTarget: form.communityTarget ? parseFloat(form.communityTarget) : undefined,
      };
      if (editing) {
        await productAPI.update(editing, data);
        toast.success('Product updated!');
      } else {
        await productAPI.create(data);
        toast.success('Product added! 🌾');
      }
      setForm(emptyForm); setEditing(null); setShowForm(false); setTab('list');
      loadProduct();
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try { await productAPI.delete(id); toast.success('Deleted'); loadProduct(); }
    catch (err) { toast.error(err.message); }
  };

  const handleToggle = async (p) => {
    try {
      await productAPI.update(p._id, { isAvailable: !p.isAvailable });
      toast.success(p.isAvailable ? 'Marked unavailable' : 'Marked available');
      loadProduct();
    } catch { toast.error('Failed to update'); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content">
      <div className="flex items-center justify-between mb-6 animate-fade-in">
        <h1 className="text-2xl font-bold text-white">My Product</h1>
        <button onClick={() => { setForm(emptyForm); setEditing(null); setTab('form'); setShowForm(true); }}
          className="btn-primary">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Tabs */}
      {showForm && (
        <div className="flex gap-1 mb-6 bg-surface-800 p-1 rounded-xl w-fit border border-white/[0.06]">
          <button onClick={() => setTab('list')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'list' ? 'bg-surface-700 text-white' : 'text-surface-400 hover:text-white'}`}>
            <Package className="w-4 h-4 inline mr-1" /> My Listings ({product.length})
          </button>
          <button onClick={() => setTab('form')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'form' ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:text-white'}`}>
            <Plus className="w-4 h-4 inline mr-1" /> {editing ? 'Edit Product' : 'Add New'}
          </button>
        </div>
      )}

      {/* Form */}
      {showForm && tab === 'form' && (
        <div className="glass-card p-6 mb-6 animate-slide-up">
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-bold text-white">{editing ? 'Edit Product' : 'Add New Product'}</h3>
            <button onClick={() => { setShowForm(false); setTab('list'); setEditing(null); }} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
              <X className="w-5 h-5 text-surface-400" />
            </button>
          </div>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Crop Name *</label>
              <input className="input-field" value={form.cropName} onChange={(e) => setForm({ ...form, cropName: e.target.value })} placeholder="Fresh Tomatoes" required />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="select-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
            </div>
            <div className="md:col-span-2 form-group">
              <label className="form-label">Description</label>
              <textarea className="textarea-field" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe your product..." />
            </div>
            <div className="form-group">
              <label className="form-label">Price per {form.unit} (₹) *</label>
              <input type="number" className="input-field" value={form.pricePerKg} onChange={(e) => setForm({ ...form, pricePerKg: e.target.value })} min="0" step="0.5" required />
            </div>
            <div className="form-group">
              <label className="form-label">Available Quantity *</label>
              <div className="flex gap-2">
                <input type="number" className="input-field flex-1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} min="0" step="0.5" required />
                <select className="select-field w-24" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Min Order ({form.unit})</label>
              <input type="number" className="input-field" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} min="0.1" step="0.1" />
            </div>
            <div className="form-group">
              <label className="form-label">Harvest Date</label>
              <input type="date" className="input-field" value={form.harvestDate} onChange={(e) => setForm({ ...form, harvestDate: e.target.value })} />
            </div>

            {/* Order Type */}
            <div className="md:col-span-2 form-group">
              <label className="form-label">Order Type</label>
              <div className="flex gap-2">
                {[{ v: 'normal', l: '🛒 Normal' }, { v: 'community', l: '⚡ Community Only' }, { v: 'both', l: '✨ Both' }].map(({ v, l }) => (
                  <button key={v} type="button" onClick={() => setForm({ ...form, orderType: v })}
                    className={`flex-1 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${form.orderType === v ? 'border-primary-500/50 bg-primary-500/10 text-primary-400' : 'border-white/[0.06] text-surface-400 hover:border-white/10'}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {form.orderType !== 'normal' && (
              <>
                <div className="form-group">
                  <label className="form-label">Community Price (₹/{form.unit})</label>
                  <input type="number" className="input-field" value={form.communityPrice} onChange={(e) => setForm({ ...form, communityPrice: e.target.value })} min="0" step="0.5" placeholder="Discounted price" />
                </div>
                <div className="form-group">
                  <label className="form-label">Community Target ({form.unit})</label>
                  <input type="number" className="input-field" value={form.communityTarget} onChange={(e) => setForm({ ...form, communityTarget: e.target.value })} min="1" placeholder="Min quantity needed" />
                </div>
              </>
            )}

            {/* Image */}
            <div className="md:col-span-2 form-group">
              <label className="form-label">Product Image</label>
              <div className="flex gap-3 items-start">
                <label className="flex-1 flex items-center gap-3 px-4 py-3 border-2 border-dashed border-white/10 rounded-xl cursor-pointer hover:border-primary-500/40 transition-colors">
                  <ImagePlus className="w-5 h-5 text-surface-400" />
                  <span className="text-sm text-surface-400">{uploading ? 'Uploading...' : 'Upload image'}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                </label>
                {form.image && (
                  <div className="relative w-16 h-16">
                    <img src={form.image} alt="preview" className="w-full h-full rounded-xl object-cover" />
                    <button type="button" onClick={() => setForm({ ...form, image: '' })}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs text-surface-500 mt-1">Or paste URL:</p>
              <input className="input-field mt-1 text-xs" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="https://..." />
            </div>

            {/* Organic toggle */}
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setForm({ ...form, isOrganic: !form.isOrganic })}
                className={`relative w-10 h-5 rounded-full transition-all ${form.isOrganic ? 'bg-primary-500' : 'bg-surface-700'}`}>
                <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.isOrganic ? 'right-0.5' : 'left-0.5'}`} />
              </button>
              <span className="text-sm text-surface-300 flex items-center gap-1.5">
                <Leaf className="w-3.5 h-3.5 text-primary-400" /> Certified Organic
              </span>
            </div>

            <div className="md:col-span-2 flex gap-3 pt-2">
              <button type="submit" disabled={saving} className="btn-primary flex-1 py-2.5">
                {saving ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</span> : editing ? 'Update Product' : 'Add Product 🌾'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary px-6">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Product List */}
      {(!showForm || tab === 'list') && (
        product.length === 0 ? (
          <div className="glass-card p-16 text-center animate-fade-in">
            <div className="text-6xl mb-4">🌾</div>
            <h3 className="text-xl font-bold text-white mb-2">No product listed yet</h3>
            <p className="text-surface-400 mb-6">Start by adding your first crop</p>
            <button onClick={() => { setForm(emptyForm); setTab('form'); setShowForm(true); }} className="btn-primary">
              <Plus className="w-4 h-4" /> Add First Product
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {product.map((p, i) => (
              <div key={p._id} className="glass-card overflow-hidden animate-fade-in hover:border-white/10 transition-all"
                style={{ animationDelay: `${i * 0.04}s` }}>
                <div className="h-40 relative overflow-hidden bg-surface-800">
                  {p.image ? <img src={p.image} alt={p.cropName} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-4xl">🌾</div>}
                  <div className={`absolute top-2 right-2 w-2 h-2 rounded-full ${p.isAvailable ? 'bg-primary-400 animate-pulse' : 'bg-surface-500'}`} />
                </div>
                <div className="p-4">
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="font-bold text-white text-sm">{p.cropName}</h3>
                    {p.isOrganic && <Leaf className="w-3.5 h-3.5 text-primary-400 flex-shrink-0" />}
                  </div>
                  <div className="flex justify-between text-xs text-surface-400 mb-3">
                    <span>₹{p.pricePerKg}/{p.unit || 'kg'}</span>
                    <span>{p.quantity} {p.unit || 'kg'} left</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleToggle(p)}
                      className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                        p.isAvailable ? 'border-primary-500/30 text-primary-400 hover:bg-primary-500/10' : 'border-white/[0.06] text-surface-400 hover:bg-white/5'
                      }`}>
                      {p.isAvailable ? <><Eye className="w-3 h-3" /> Listed</> : <><EyeOff className="w-3 h-3" /> Hidden</>}
                    </button>
                    <button onClick={() => startEdit(p)} className="p-1.5 rounded-lg hover:bg-white/10 text-surface-400 hover:text-white transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(p._id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-400 hover:text-red-400 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
