import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLocation as useGeoLocation } from '../../context/LocationContext';
import { authAPI } from '../../services/api';
import {
  ChevronLeft, ChevronRight, User, Phone, Lock, MapPin,
  Tractor, Leaf, Tag, CheckCircle2, Plus, X,
} from 'lucide-react';
import toast from 'react-hot-toast';

const STEPS = ['Personal Info', 'Farm Details', 'Location', 'Set Password'];

const CROP_SUGGESTIONS = [
  'Tomatoes', 'Onions', 'Potatoes', 'Mangoes', 'Grapes', 'Bananas',
  'Rice', 'Wheat', 'Turmeric', 'Chillies', 'Coriander', 'Spinach',
  'Cauliflower', 'Cabbage', 'Brinjal', 'Okra', 'Beans', 'Pumpkin',
];

const EMPTY = {
  // Step 1 – Personal
  name: '', phone: '', email: '',
  // Step 2 – Farm
  farmName: '', farmSize: '', farmLocation: '', description: '', crops: [],
  // Step 3 – Location
  lat: '', lng: '', city: '', address: '',
  // Step 4 – Password
  password: '', confirmPassword: '',
};

export default function HelperRegisterFarmer() {
  const navigate = useNavigate();
  const { location } = useGeoLocation();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [cropInput, setCropInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null); // holds created farmer info

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Use helper's current GPS for the farmer's location
  const useMyLocation = () => {
    if (!location) return toast.error('Location not available');
    set('lat', location.lat.toFixed(6));
    set('lng', location.lng.toFixed(6));
    set('city', location.city || '');
    set('address', location.address || '');
    toast.success('Location filled from GPS!');
  };

  const addCrop = (crop) => {
    const c = crop.trim();
    if (!c) return;
    if (form.crops.includes(c)) return;
    set('crops', [...form.crops, c]);
    setCropInput('');
  };

  const removeCrop = (c) => set('crops', form.crops.filter(x => x !== c));

  const validate = () => {
    if (step === 0) {
      if (!form.name.trim()) return 'Enter farmer\'s full name';
      if (!/^[0-9]{10}$/.test(form.phone)) return 'Enter a valid 10-digit phone number';
    }
    if (step === 1) {
      if (!form.farmName.trim()) return 'Enter farm name';
    }
    if (step === 2) {
      if (!form.city.trim()) return 'Enter city/village';
    }
    if (step === 3) {
      if (form.password.length < 6) return 'Password must be at least 6 characters';
      if (form.password !== form.confirmPassword) return 'Passwords do not match';
    }
    return null;
  };

  const next = () => {
    const err = validate();
    if (err) return toast.error(err);
    setStep(s => s + 1);
  };

  const handleSubmit = async () => {
    const err = validate();
    if (err) return toast.error(err);
    setSubmitting(true);
    try {
      const res = await authAPI.onboardFarmer({
        name: form.name,
        phone: form.phone,
        email: form.email,
        password: form.password,
        farmName: form.farmName,
        farmSize: form.farmSize,
        farmLocation: form.farmLocation || form.city,
        crops: form.crops,
        description: form.description,
        lat: form.lat || location?.lat || 0,
        lng: form.lng || location?.lng || 0,
        city: form.city,
        address: form.address,
      });
      setDone(res.farmer);
      toast.success(`${form.name} is now registered! 🎉`);
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Success Screen ───
  if (done) {
    return (
      <div className="page-content max-w-md mx-auto">
        <div className="glass-card p-10 text-center animate-scale-in">
          <CheckCircle2 className="w-16 h-16 text-primary-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-1">Farmer Registered! 🌾</h2>
          <p className="text-surface-400 mb-5">
            <span className="text-white font-semibold">{done.name}</span> can now log in
            and start listing product.
          </p>
          <div className="p-4 bg-surface-800/60 rounded-xl text-left space-y-2 mb-6 text-sm">
            <div className="flex justify-between">
              <span className="text-surface-400">Phone</span>
              <span className="text-white font-mono">{form.phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">Password</span>
              <span className="text-white font-mono">{form.password}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">Farm</span>
              <span className="text-white">{form.farmName}</span>
            </div>
            <p className="text-[10px] text-surface-500 pt-1 border-t border-white/[0.04]">
              Share these credentials with the farmer so they can log in.
            </p>
          </div>
          <div className="flex gap-3 justify-center">
            <button onClick={() => { setForm(EMPTY); setStep(0); setDone(null); }} className="btn-primary">
              Register Another
            </button>
            <button onClick={() => navigate('/helper')} className="btn-secondary">Dashboard</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content max-w-xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 animate-fade-in">
        <button onClick={() => step === 0 ? navigate('/helper') : setStep(s => s - 1)}
          className="p-2 rounded-xl hover:bg-white/5 text-surface-400 hover:text-white transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">Register New Farmer</h1>
          <p className="text-surface-400 text-sm">Create a farmer account on their behalf</p>
        </div>
      </div>

      {/* Step Progress */}
      <div className="flex items-center mb-8 animate-fade-in">
        {STEPS.map((s, i) => (
          <div key={i} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all
                ${i < step ? 'bg-primary-500 border-primary-500 text-white' :
                  i === step ? 'border-primary-500 text-primary-400 bg-primary-500/10' :
                  'border-surface-700 text-surface-600'}`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className={`text-[9px] font-medium hidden sm:block ${i <= step ? 'text-primary-400' : 'text-surface-600'}`}>{s}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-px mx-1 mb-3 ${i < step ? 'bg-primary-500/50' : 'bg-surface-800'}`} />
            )}
          </div>
        ))}
      </div>

      <div className="glass-card p-6 animate-fade-in">

        {/* ─── Step 0: Personal Info ─── */}
        {step === 0 && (
          <div className="space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-primary-400" /> Farmer's Personal Information
            </h3>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                <input value={form.name} onChange={e => set('name', e.target.value)}
                  placeholder="e.g. Ramesh Kumar" className="input-field pl-10" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number * <span className="text-surface-500 font-normal">(used to login)</span></label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                <input value={form.phone} onChange={e => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number" className="input-field pl-10" maxLength={10} />
              </div>
              <p className="text-[10px] text-surface-500 mt-1">The farmer will use this to log in</p>
            </div>
            <div className="form-group">
              <label className="form-label">Email <span className="text-surface-500 font-normal">(optional)</span></label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                placeholder="farmer@example.com" className="input-field" />
            </div>
          </div>
        )}

        {/* ─── Step 1: Farm Details ─── */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2 mb-4">
              <Tractor className="w-4 h-4 text-accent-400" /> Farm Details
            </h3>
            <div className="form-group">
              <label className="form-label">Farm Name *</label>
              <input value={form.farmName} onChange={e => set('farmName', e.target.value)}
                placeholder="e.g. Ramesh Organic Farm" className="input-field" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">Farm Size</label>
                <input value={form.farmSize} onChange={e => set('farmSize', e.target.value)}
                  placeholder="e.g. 5 acres" className="input-field" />
              </div>
              <div className="form-group">
                <label className="form-label">Farm Village/Area</label>
                <input value={form.farmLocation} onChange={e => set('farmLocation', e.target.value)}
                  placeholder="e.g. Hesaraghatta" className="input-field" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">About the Farm</label>
              <textarea value={form.description} onChange={e => set('description', e.target.value)}
                rows={3} placeholder="Describe farming methods, certifications, specialties..."
                className="textarea-field" />
            </div>

            {/* Crops grown */}
            <div className="form-group">
              <label className="form-label">Crops Grown</label>
              <div className="flex gap-2 mb-2">
                <input value={cropInput} onChange={e => setCropInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCrop(cropInput); } }}
                  placeholder="Type crop and press Enter" className="input-field" />
                <button onClick={() => addCrop(cropInput)} type="button" className="btn-secondary px-3 py-2">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {form.crops.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.crops.map(c => (
                    <span key={c} className="badge-green flex items-center gap-1">
                      {c}
                      <button onClick={() => removeCrop(c)} className="hover:text-red-400 transition-colors">
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <p className="text-[10px] text-surface-500 mb-2">Quick add:</p>
              <div className="flex flex-wrap gap-1.5">
                {CROP_SUGGESTIONS.filter(c => !form.crops.includes(c)).slice(0, 10).map(c => (
                  <button key={c} type="button" onClick={() => addCrop(c)}
                    className="px-2 py-0.5 rounded-lg bg-surface-800 hover:bg-surface-700 text-surface-300 text-[10px] transition-colors border border-white/[0.04]">
                    + {c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ─── Step 2: Location ─── */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2 mb-4">
              <MapPin className="w-4 h-4 text-blue-400" /> Farm Location
            </h3>
            <p className="text-sm text-surface-400">
              This determines which consumers can see the farmer's product (5 km radius).
            </p>
            <button type="button" onClick={useMyLocation}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-medium hover:bg-primary-500/15 transition-all">
              <MapPin className="w-4 h-4" />
              Use My Current Location (Helper's GPS)
            </button>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-surface-800" />
              <span className="text-xs text-surface-500">or enter manually</span>
              <div className="flex-1 h-px bg-surface-800" />
            </div>
            <div className="form-group">
              <label className="form-label">City / Village *</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                <input value={form.city} onChange={e => set('city', e.target.value)}
                  placeholder="e.g. Bengaluru, Mysuru" className="input-field pl-10" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Full Address</label>
              <input value={form.address} onChange={e => set('address', e.target.value)}
                placeholder="e.g. 14, Hesaraghatta Road" className="input-field" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">Latitude</label>
                <input type="number" value={form.lat} onChange={e => set('lat', e.target.value)}
                  placeholder="e.g. 12.9716" className="input-field" step="any" />
              </div>
              <div className="form-group">
                <label className="form-label">Longitude</label>
                <input type="number" value={form.lng} onChange={e => set('lng', e.target.value)}
                  placeholder="e.g. 77.5946" className="input-field" step="any" />
              </div>
            </div>
            {form.lat && form.lng && (
              <div className="flex items-center gap-2 text-xs text-primary-400 bg-primary-500/5 p-2 rounded-lg border border-primary-500/15">
                <MapPin className="w-3 h-3" />
                Location set: {parseFloat(form.lat).toFixed(4)}, {parseFloat(form.lng).toFixed(4)}
              </div>
            )}
          </div>
        )}

        {/* ─── Step 3: Set Password ─── */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2 mb-4">
              <Lock className="w-4 h-4 text-yellow-400" /> Set Login Password
            </h3>
            <div className="p-4 bg-yellow-500/5 border border-yellow-500/15 rounded-xl text-sm text-yellow-400 mb-2">
              ⚠️ Share these credentials with the farmer after registration so they can log in independently.
            </div>
            <div className="form-group">
              <label className="form-label">Password *</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                <input type="password" value={form.password} onChange={e => set('password', e.target.value)}
                  placeholder="Min. 6 characters" className="input-field pl-10" />
              </div>
              <p className="text-[10px] text-surface-500 mt-1">Suggestion: use the farmer's name + birth year (e.g. ramesh1980)</p>
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                <input type="password" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)}
                  placeholder="Repeat password" className="input-field pl-10" />
              </div>
              {form.confirmPassword && form.password !== form.confirmPassword && (
                <p className="text-[10px] text-red-400 mt-1">Passwords do not match</p>
              )}
            </div>

            {/* Final Summary */}
            <div className="p-4 bg-surface-800/60 rounded-xl space-y-1.5 text-xs">
              <p className="font-semibold text-white mb-2">Summary</p>
              {[
                ['Farmer', form.name],
                ['Phone', form.phone],
                ['Farm', form.farmName],
                ['Location', form.city],
                ['Crops', form.crops.join(', ') || 'None specified'],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <span className="text-surface-500 w-20 flex-shrink-0">{k}</span>
                  <span className="text-surface-300">{v || '—'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex gap-3 mt-6">
          {step > 0 && (
            <button onClick={() => setStep(s => s - 1)} className="btn-secondary flex-1">
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button onClick={next} className="btn-primary flex-1">
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={submitting} className="btn-primary flex-1">
              {submitting
                ? <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Registering...
                  </span>
                : '🌾 Register Farmer'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
