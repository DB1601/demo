import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI, productAPI } from '../../services/api';
import StatsCard from '../../components/StatsCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Link } from 'react-router-dom';
import { Users, Leaf, Plus, ExternalLink, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';

export default function HelperDashboard() {
  const { user } = useAuth();
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    adminAPI.getUsers('farmer')
      .then(setFarmers)
      .catch((err) => {
        console.error('Helper dashboard error:', err);
        setError(true);
        toast.error('Failed to load farmers. Please refresh.');
      })
      .finally(() => setLoading(false));
  }, []);

  // Show spinner while loading (before checking approval)
  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  // Check approval only after loading completes
  if (!user.isApproved) {
    return (
      <div className="page-content max-w-md mx-auto">
        <div className="glass-card p-12 text-center animate-fade-in">
          <div className="text-5xl mb-4">⏳</div>
          <h2 className="text-xl font-bold text-white mb-2">Approval Pending</h2>
          <p className="text-surface-400">Your helper account is awaiting admin approval. You'll be notified once approved.</p>
        </div>
      </div>
    );
  }

  const helperOnboarded = farmers.filter((f) => f.helperOnboardedBy?.toString() === user._id || false);

  return (
    <div className="page-content">
      <div className="flex items-start justify-between mb-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-white">Helper Dashboard 🤝</h1>
          <p className="text-surface-400 text-sm">{user.helperDetails?.serviceArea} · {user.helperDetails?.organisation}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="animate-fade-in stagger-1"><StatsCard title="Farmers" value={farmers.length} icon="🌾" color="primary" /></div>
        <div className="animate-fade-in stagger-2"><StatsCard title="Onboarded" value={helperOnboarded.length} icon="✅" color="green" /></div>
        <div className="animate-fade-in stagger-3"><StatsCard title="Service Area" value={user.helperDetails?.serviceArea?.split(' ')[0] || 'N/A'} icon="📍" color="blue" /></div>
        <div className="animate-fade-in stagger-4"><StatsCard title="Experience" value={user.helperDetails?.experience || 'N/A'} icon="🏅" color="accent" /></div>
      </div>

      {/* Quick Actions */}
      <div className="glass-card p-5 mb-6 animate-fade-in">
        <h3 className="font-bold text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Link to="/helper/register-farmer" className="glass-card p-4 text-center hover:border-yellow-500/30 transition-all group">
            <UserPlus className="w-8 h-8 text-yellow-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-sm font-semibold text-white">Register Farmer</p>
            <p className="text-xs text-surface-400 mt-0.5">Onboard a new farmer</p>
          </Link>
          <Link to="/helper/add-product" className="glass-card p-4 text-center hover:border-primary-500/30 transition-all group">
            <Leaf className="w-8 h-8 text-primary-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-sm font-semibold text-white">Add Product</p>
            <p className="text-xs text-surface-400 mt-0.5">List for a farmer</p>
          </Link>
          <Link to="/helper/farmers" className="glass-card p-4 text-center hover:border-blue-500/30 transition-all group">
            <Users className="w-8 h-8 text-blue-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-sm font-semibold text-white">Manage Farmers</p>
            <p className="text-xs text-surface-400 mt-0.5">View all farmers</p>
          </Link>
        </div>

      </div>

      {/* Farmer List */}
      <div className="glass-card p-5 animate-fade-in">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2"><Users className="w-4 h-4 text-primary-400" />Farmers in Your Area</h3>
        {farmers.length === 0 ? (
          <p className="text-center text-surface-500 py-8">No farmers found in your service area</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {farmers.slice(0, 6).map((farmer, i) => (
              <div key={farmer._id} className="flex items-center gap-3 p-3 bg-surface-800/50 rounded-xl animate-fade-in"
                style={{ animationDelay: `${i * 0.04}s` }}>
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-surface-700 flex-shrink-0">
                  {farmer.avatar ? <img src={farmer.avatar} alt={farmer.name} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-sm text-surface-400 font-bold">{farmer.name[0]}</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white">{farmer.name}</p>
                  <p className="text-xs text-surface-400">{farmer.farmDetails?.farmName || farmer.location?.city}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {farmer.isVerified && <span className="badge-green text-[9px]">✓ Verified</span>}
                  <span className="badge-gray text-[9px]">{farmer.location?.city}</span>
                </div>
              </div>
            ))}
          </div>
        )}
        {farmers.length > 6 && (
          <Link to="/helper/farmers" className="btn-ghost w-full mt-4 justify-center text-xs">
            View all {farmers.length} farmers <ExternalLink className="w-3 h-3" />
          </Link>
        )}
      </div>
    </div>
  );
}
