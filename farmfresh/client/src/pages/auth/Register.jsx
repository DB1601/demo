import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Leaf, Phone, Lock, User, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

const roles = [
  { value: 'consumer', label: '🛒 Consumer', desc: 'Buy fresh product from local farmers' },
  { value: 'farmer', label: '🌾 Farmer', desc: 'Sell your product directly to consumers' },
  { value: 'driver', label: '🚗 Driver', desc: 'Deliver orders and earn money' },
  { value: 'helper', label: '🤝 Helper', desc: 'Help farmers manage their digital presence' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', phone: '', password: '', role: 'consumer', email: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      const user = await register(form);
      toast.success(`Welcome, ${user.name.split(' ')[0]}! 🌾`);
      const routes = { farmer: '/farmer', consumer: '/marketplace', driver: '/driver', helper: '/helper' };
      navigate(routes[user.role] || '/marketplace');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md animate-fade-in">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-primary-500/20 rounded-xl flex items-center justify-center">
            <Leaf className="w-5 h-5 text-primary-400" />
          </div>
          <span className="text-xl font-bold gradient-text">FarmFresh Direct</span>
        </div>

        <h2 className="text-3xl font-bold text-white mb-2">Create account</h2>
        <p className="text-surface-400 mb-8">Join the local farming community</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role selection */}
          <div>
            <label className="form-label">I am a...</label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {roles.map((r) => (
                <button key={r.value} type="button" onClick={() => setForm({ ...form, role: r.value })}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    form.role === r.value
                      ? 'border-primary-500/50 bg-primary-500/10'
                      : 'border-white/[0.06] bg-surface-800/50 hover:border-white/10'
                  }`}>
                  <p className="text-sm font-semibold text-white">{r.label}</p>
                  <p className="text-[10px] text-surface-400 mt-0.5 leading-tight">{r.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Rajesh Kumar" required className="input-field pl-10" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210" required className="input-field pl-10" maxLength={10} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters" required className="input-field pl-10" minLength={6} />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base mt-2">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating account...
              </span>
            ) : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-surface-400 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
