import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import { Leaf, Phone, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, RotateCcw, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

const STEPS = { CREDENTIALS: 'credentials', OTP: 'otp' };

export default function Login() {
  const { loginWithOtp } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(STEPS.CREDENTIALS);
  const [form, setForm] = useState({ phone: '', password: '' });
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoOtp, setDemoOtp] = useState(null);
  const [resendTimer, setResendTimer] = useState(0);
  const otpRefs = useRef([]);
  const timerRef = useRef(null);

  // Countdown timer for resend
  useEffect(() => {
    if (resendTimer > 0) {
      timerRef.current = setTimeout(() => setResendTimer(t => t - 1), 1000);
    }
    return () => clearTimeout(timerRef.current);
  }, [resendTimer]);

  // Step 1 — Send OTP via backend
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (form.phone.length !== 10) return toast.error('Enter a valid 10-digit phone number');
    setLoading(true);
    try {
      const res = await authAPI.sendOtp(form.phone);
      setDemoOtp(res.demoOtp || null);
      setStep(STEPS.OTP);
      setOtp(['', '', '', '', '', '']);
      setResendTimer(30);
      toast.success('OTP sent! Check your server console 📱');
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP digit input with auto-focus
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
    // Auto-submit when last digit filled
    if (index === 5 && value) {
      const complete = [...newOtp.slice(0, 5), value].join('');
      if (complete.length === 6) setTimeout(() => submitOtp(complete), 150);
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (text.length === 6) {
      setOtp(text.split(''));
      otpRefs.current[5]?.focus();
      setTimeout(() => submitOtp(text), 150);
    }
  };

  // Step 2 — Verify OTP and login
  const submitOtp = async (otpString) => {
    if (otpString.length !== 6) return toast.error('Enter all 6 digits');
    setLoading(true);
    try {
      const user = await authAPI.verifyOtp({ phone: form.phone, password: form.password, otp: otpString });
      loginWithOtp(user);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}! 🌾`);
      const routes = { farmer: '/farmer', consumer: '/marketplace', driver: '/driver', admin: '/admin', helper: '/helper' };
      navigate(routes[user.role] || '/marketplace');
    } catch (err) {
      toast.error(err.message);
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    submitOtp(otp.join(''));
  };

  // Resend OTP
  const handleResend = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    try {
      const res = await authAPI.sendOtp(form.phone);
      setDemoOtp(res.demoOtp || null);
      setOtp(['', '', '', '', '', '']);
      setResendTimer(30);
      toast.success('New OTP sent!');
      otpRefs.current[0]?.focus();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (phone, pass) => {
    setForm({ phone, password: pass });
    setStep(STEPS.CREDENTIALS);
  };

  return (
    <div className="min-h-screen bg-surface-950 flex">
      {/* Left — Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-primary-900/30 to-surface-950 items-center justify-center">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1200')] bg-cover bg-center opacity-10" />
        <div className="relative z-10 text-center p-12 max-w-md">
          <div className="w-20 h-20 bg-primary-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-primary-500/30">
            <Leaf className="w-10 h-10 text-primary-400" />
          </div>
          <h1 className="text-4xl font-bold gradient-text mb-4">FarmFresh Direct</h1>
          <p className="text-surface-300 text-lg leading-relaxed">
            Connecting farmers and consumers within 5 km. Fresh products, fair prices, real-time delivery.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4">
            {[
              { emoji: '🌾', label: 'Fresh Products' },
              { emoji: '📍', label: '5 KM Radius' },
              { emoji: '⚡', label: 'Real-time' },
            ].map(({ emoji, label }) => (
              <div key={label} className="glass-card p-4 text-center">
                <div className="text-2xl mb-2">{emoji}</div>
                <p className="text-xs text-surface-400">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md animate-fade-in">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-primary-500/20 rounded-xl flex items-center justify-center">
              <Leaf className="w-5 h-5 text-primary-400" />
            </div>
            <span className="text-xl font-bold gradient-text">FarmFresh Direct</span>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-3 mb-8">
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all
                ${step === STEPS.OTP ? 'bg-primary-500 border-primary-500 text-white' : 'border-primary-500 text-primary-400'}`}>
                {step === STEPS.OTP ? <CheckCircle2 className="w-4 h-4" /> : '1'}
              </div>
              <span className="text-xs text-surface-400">Credentials</span>
            </div>
            <div className={`flex-1 h-px transition-colors ${step === STEPS.OTP ? 'bg-primary-500' : 'bg-surface-700'}`} />
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all
                ${step === STEPS.OTP ? 'border-primary-500 text-primary-400' : 'border-surface-700 text-surface-600'}`}>
                2
              </div>
              <span className={`text-xs ${step === STEPS.OTP ? 'text-surface-400' : 'text-surface-600'}`}>Verify OTP</span>
            </div>
          </div>

          {/* ─── Step 1: Credentials ─── */}
          {step === STEPS.CREDENTIALS && (
            <>
              <h2 className="text-3xl font-bold text-white mb-2">Welcome back</h2>
              <p className="text-surface-400 mb-8">Sign in to your account</p>

              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                    <input type="tel" value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="9876543210" required className="input-field pl-10" maxLength={10} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                    <input type={showPass ? 'text' : 'password'} value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Enter your password" required className="input-field pl-10 pr-10" />
                    <button type="button" onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-500 hover:text-white transition-colors">
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base mt-6">
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending OTP...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">Send OTP <ArrowRight className="w-4 h-4" /></span>
                  )}
                </button>
              </form>

              {/* Quick Login */}
              <div className="mt-8">
                <p className="text-xs text-surface-500 mb-3 font-medium">Quick demo login:</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { role: 'Farmer', phone: '9876543210', pass: 'farmer123', color: 'text-primary-400' },
                    { role: 'Consumer', phone: '9988776655', pass: 'consumer123', color: 'text-blue-400' },
                    { role: 'Driver', phone: '9111222333', pass: 'driver123', color: 'text-accent-400' },
                    { role: 'Admin', phone: '9000000000', pass: 'admin123', color: 'text-purple-400' },
                    { role: 'Helper', phone: '9777000001', pass: 'helper123', color: 'text-yellow-400' },
                  ].map(({ role, phone, pass, color }) => (
                    <button key={role} onClick={() => quickLogin(phone, pass)}
                      className="text-left p-2.5 glass-card hover:border-white/10 transition-all">
                      <p className={`text-xs font-bold ${color}`}>{role}</p>
                      <p className="text-[10px] text-surface-500 mt-0.5">{phone}</p>
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-center text-sm text-surface-400 mt-6">
                New to FarmFresh?{' '}
                <Link to="/register" className="text-primary-400 hover:text-primary-300 font-medium">Create account</Link>
              </p>
            </>
          )}

          {/* ─── Step 2: OTP Verification ─── */}
          {step === STEPS.OTP && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-primary-500/15 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-primary-500/20">
                  <ShieldCheck className="w-8 h-8 text-primary-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Enter OTP</h2>
                <p className="text-surface-400 text-sm">
                  We sent a 6-digit code to<br />
                  <span className="text-white font-semibold">+91 {form.phone}</span>
                </p>
              </div>

              {/* OTP shown on screen (from server response) */}
              {demoOtp && (
                <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                  <p className="text-xs font-semibold text-yellow-400 mb-1">📟 Your OTP (Demo mode)</p>
                  <p className="text-3xl font-bold text-white tracking-[0.4em]">{demoOtp}</p>
                  <p className="text-[10px] text-yellow-500/60 mt-1">Also printed in the server terminal (CMD)</p>
                </div>
              )}

              {/* If no demoOtp, show where to look */}
              {!demoOtp && (
                <div className="mb-6 p-4 bg-surface-800/60 border border-white/[0.06] rounded-xl">
                  <p className="text-xs font-semibold text-surface-300 mb-1">📟 Where is my OTP?</p>
                  <p className="text-xs text-surface-400">Check the <span className="text-white font-semibold">server terminal / CMD</span> window where you ran <code className="text-primary-400">npm run dev</code></p>
                  <p className="text-xs text-surface-500 mt-1">It prints: <code className="text-primary-300">📱 OTP for 98765...: 123456</code></p>
                </div>
              )}

              <form onSubmit={handleVerifyOtp}>
                <div className="flex gap-3 justify-center mb-6" onPaste={handleOtpPaste}>
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={el => otpRefs.current[i] = el}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={e => handleOtpChange(i, e.target.value)}
                      onKeyDown={e => handleOtpKeyDown(i, e)}
                      className={`w-12 h-14 text-center text-xl font-bold rounded-xl border-2 bg-surface-800 text-white transition-all focus:outline-none
                        ${digit ? 'border-primary-500 bg-primary-500/10' : 'border-surface-700 focus:border-primary-500/70'}`}
                    />
                  ))}
                </div>

                <button type="submit" disabled={loading || otp.join('').length !== 6}
                  className="btn-primary w-full py-3 text-base mb-4">
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Verifying...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Verify & Sign In</span>
                  )}
                </button>
              </form>

              <div className="flex items-center justify-between text-sm">
                <button onClick={() => { setStep(STEPS.CREDENTIALS); setDemoOtp(null); }}
                  className="text-surface-400 hover:text-white flex items-center gap-1.5 transition-colors">
                  <ArrowRight className="w-3.5 h-3.5 rotate-180" /> Change number
                </button>
                <button onClick={handleResend} disabled={resendTimer > 0 || loading}
                  className="flex items-center gap-1.5 text-surface-400 hover:text-primary-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                  <RotateCcw className="w-3.5 h-3.5" />
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
