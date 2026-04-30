import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { uploadAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { User, Phone, MapPin, Save, ImagePlus } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', avatar: '' });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user) setForm({ name: user.name || '', email: user.email || '', avatar: user.avatar || '' });
  }, [user]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadAPI.upload(file);
      setForm((f) => ({ ...f, avatar: url }));
      toast.success('Photo updated!');
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const updated = await authAPI.updateProfile(form);
      updateUser(updated);
      toast.success('Profile updated! ✅');
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  if (!user) return <LoadingSpinner />;

  const roleColors = {
    farmer: 'text-primary-400 bg-primary-500/10',
    consumer: 'text-blue-400 bg-blue-500/10',
    driver: 'text-accent-400 bg-accent-500/10',
    admin: 'text-purple-400 bg-purple-500/10',
    helper: 'text-yellow-400 bg-yellow-500/10',
  };

  return (
    <div className="page-content max-w-xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-6 animate-fade-in">My Profile</h1>
      <div className="glass-card p-6 animate-fade-in">
        {/* Avatar */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative group w-24 h-24">
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-surface-800 border-2 border-white/10">
              {form.avatar ? <img src={form.avatar} alt="Avatar" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-4xl text-surface-400 font-bold">{user.name?.[0]}</div>}
            </div>
            <label className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/50 opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
              <ImagePlus className="w-6 h-6 text-white" />
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </div>
          <div className="mt-3 text-center">
            <p className="font-bold text-white">{user.name}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold mt-1 inline-block capitalize ${roleColors[user.role]}`}>
              {user.role}
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field pl-10" required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email (optional)</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field" placeholder="your@email.com" />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input type="text" value={user.phone} className="input-field pl-10 opacity-50" disabled />
            </div>
            <p className="text-[10px] text-surface-500 mt-1">Phone number cannot be changed</p>
          </div>
          {user.location?.city && (
            <div className="flex items-center gap-2 p-3 bg-surface-800/50 rounded-xl text-sm">
              <MapPin className="w-4 h-4 text-primary-400" />
              <span className="text-surface-300">{user.location.address}, {user.location.city}</span>
              <span className="badge-green text-[9px] ml-auto">GPS Active</span>
            </div>
          )}
          <button type="submit" disabled={loading || uploading} className="btn-primary w-full py-3">
            {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</span>
              : <><Save className="w-4 h-4" /> Save Changes</>}
          </button>
        </form>
      </div>
    </div>
  );
}
