import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Settings, Save } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminSettings() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminAPI.getSettings().then(setSettings).finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminAPI.updateSettings(settings);
      toast.success('Settings saved! ✅');
    } catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const update = (field, value) => setSettings((s) => ({ ...s, [field]: value }));
  const updateNested = (parent, field, value) => setSettings((s) => ({ ...s, [parent]: { ...s[parent], [field]: value } }));

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content max-w-3xl">
      <div className="flex items-center gap-3 mb-6 animate-fade-in">
        <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
          <Settings className="w-5 h-5 text-purple-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Platform Settings</h1>
          <p className="text-surface-400 text-sm">Configure pricing, fees, and limits</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Delivery Pricing */}
        <div className="glass-card p-6 animate-fade-in">
          <h3 className="font-bold text-white mb-4">🚚 Delivery Pricing</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Base Fee (₹)</label>
              <input type="number" className="input-field" value={settings?.baseFee || 0}
                onChange={(e) => update('baseFee', parseFloat(e.target.value))} min="0" step="1" />
              <p className="text-[10px] text-surface-500 mt-1">For first 2 km</p>
            </div>
            <div className="form-group">
              <label className="form-label">Per KM Rate (₹)</label>
              <input type="number" className="input-field" value={settings?.perKmRate || 0}
                onChange={(e) => update('perKmRate', parseFloat(e.target.value))} min="0" step="0.5" />
              <p className="text-[10px] text-surface-500 mt-1">Beyond 2 km</p>
            </div>
            <div className="form-group">
              <label className="form-label">Free Delivery Threshold (₹)</label>
              <input type="number" className="input-field" value={settings?.freeDeliveryThreshold || 0}
                onChange={(e) => update('freeDeliveryThreshold', parseFloat(e.target.value))} min="0" step="10" />
              <p className="text-[10px] text-surface-500 mt-1">Orders above this get free delivery</p>
            </div>
            <div className="form-group">
              <label className="form-label">Max Service Radius (km)</label>
              <input type="number" className="input-field" value={settings?.maxRadius || 5}
                onChange={(e) => update('maxRadius', parseFloat(e.target.value))} min="1" max="20" step="0.5" />
            </div>
          </div>
        </div>

        {/* Peak Hours */}
        <div className="glass-card p-6 animate-fade-in stagger-1">
          <h3 className="font-bold text-white mb-4">⚡ Peak Hour Surge</h3>
          <div className="space-y-4">
            {[
              { key: 'peakHours', label: 'Morning Peak', desc: 'e.g. 8 AM – 10 AM' },
              { key: 'eveningPeak', label: 'Evening Peak', desc: 'e.g. 5 PM – 8 PM' },
            ].map(({ key, label, desc }) => (
              <div key={key} className="p-4 bg-surface-800/50 rounded-xl">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-semibold text-white">{label}</p>
                    <p className="text-xs text-surface-500">{desc}</p>
                  </div>
                  <button type="button"
                    onClick={() => updateNested(key, 'enabled', !settings?.[key]?.enabled)}
                    className={`relative w-10 h-5 rounded-full transition-all ${settings?.[key]?.enabled ? 'bg-primary-500' : 'bg-surface-700'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${settings?.[key]?.enabled ? 'right-0.5' : 'left-0.5'}`} />
                  </button>
                </div>
                {settings?.[key]?.enabled && (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="form-group">
                      <label className="form-label">Start (hr)</label>
                      <input type="number" className="input-field" value={settings?.[key]?.start || 0}
                        onChange={(e) => updateNested(key, 'start', parseInt(e.target.value))} min="0" max="23" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">End (hr)</label>
                      <input type="number" className="input-field" value={settings?.[key]?.end || 0}
                        onChange={(e) => updateNested(key, 'end', parseInt(e.target.value))} min="0" max="23" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Multiplier</label>
                      <input type="number" className="input-field" value={settings?.[key]?.multiplier || 1}
                        onChange={(e) => updateNested(key, 'multiplier', parseFloat(e.target.value))} min="1" max="3" step="0.05" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Commission */}
        <div className="glass-card p-6 animate-fade-in stagger-2">
          <h3 className="font-bold text-white mb-4">💰 Commission & Payouts</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Platform Commission (%)</label>
              <input type="number" className="input-field" value={settings?.platformCommission || 5}
                onChange={(e) => update('platformCommission', parseFloat(e.target.value))} min="0" max="30" step="0.5" />
            </div>
            <div className="form-group">
              <label className="form-label">Driver Min Payout (₹)</label>
              <input type="number" className="input-field" value={settings?.driverMinPayout || 15}
                onChange={(e) => update('driverMinPayout', parseFloat(e.target.value))} min="0" step="1" />
            </div>
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary w-full py-3 text-base">
          {saving ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</span>
            : <><Save className="w-4 h-4" /> Save Settings</>}
        </button>
      </form>
    </div>
  );
}
