import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Search, UserCheck, UserX, Trash2, Shield } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLE_BADGE = {
  farmer: 'badge-green', consumer: 'badge-blue', driver: 'badge-orange',
  admin: 'badge-purple', helper: 'badge-yellow',
};

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    adminAPI.getUsers(roleFilter === 'all' ? '' : roleFilter)
      .then(setUsers).catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, [roleFilter]);

  const handleToggle = async (id) => {
    try {
      const res = await adminAPI.toggleUserActive(id);
      setUsers((prev) => prev.map((u) => u._id === id ? { ...u, isActive: res.user.isActive } : u));
      toast.success(res.message);
    } catch { toast.error('Failed to update'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Permanently delete this user? This cannot be undone.')) return;
    try {
      await adminAPI.deleteUser(id);
      setUsers((prev) => prev.filter((u) => u._id !== id));
      toast.success('User deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleApproveHelper = async (id) => {
    try {
      await adminAPI.approveHelper(id);
      setUsers((prev) => prev.map((u) => u._id === id ? { ...u, isApproved: true } : u));
      toast.success('Helper approved!');
    } catch { toast.error('Failed'); }
  };

  const filtered = users.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.phone.includes(search) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 animate-fade-in">
        <h1 className="text-2xl font-bold text-white">Manage Users</h1>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
            <input type="text" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9 py-2 w-48" />
          </div>
        </div>
      </div>

      {/* Role filter tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'farmer', 'consumer', 'driver', 'helper', 'admin'].map((r) => (
          <button key={r} onClick={() => setRoleFilter(r)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all border ${
              roleFilter === r ? 'border-primary-500/50 bg-primary-500/10 text-primary-400' : 'border-white/[0.06] text-surface-400 hover:text-white hover:border-white/10'
            }`}>
            {r} {r === 'all' ? `(${users.length})` : `(${users.filter((u) => u.role === r).length})`}
          </button>
        ))}
      </div>

      <div className="glass-card overflow-hidden animate-fade-in">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] bg-surface-800/30">
                <th className="text-left px-5 py-3 text-surface-400 font-medium">User</th>
                <th className="text-left px-4 py-3 text-surface-400 font-medium">Role</th>
                <th className="text-left px-4 py-3 text-surface-400 font-medium">Phone</th>
                <th className="text-left px-4 py-3 text-surface-400 font-medium">Location</th>
                <th className="text-left px-4 py-3 text-surface-400 font-medium">Status</th>
                <th className="text-left px-4 py-3 text-surface-400 font-medium">Joined</th>
                <th className="text-right px-5 py-3 text-surface-400 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u, i) => (
                <tr key={u._id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl overflow-hidden bg-surface-800 flex-shrink-0">
                        {u.avatar ? <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center text-surface-400 text-sm font-bold">{u.name[0]}</div>}
                      </div>
                      <div>
                        <p className="text-white font-medium">{u.name}</p>
                        <p className="text-xs text-surface-500">{u.email || '-'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={ROLE_BADGE[u.role] || 'badge-gray'}>{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-surface-300 text-xs">{u.phone}</td>
                  <td className="px-4 py-3 text-surface-400 text-xs">{u.location?.city || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.isActive ? 'badge-green' : 'badge-red'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-primary-400' : 'bg-red-400'}`} />
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-surface-500 text-xs">{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {u.role === 'helper' && !u.isApproved && (
                        <button onClick={() => handleApproveHelper(u._id)}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 text-xs transition-colors">
                          <Shield className="w-3 h-3" /> Approve
                        </button>
                      )}
                      <button onClick={() => handleToggle(u._id)}
                        className={`p-1.5 rounded-lg transition-colors ${u.isActive ? 'hover:bg-red-500/10 text-surface-400 hover:text-red-400' : 'hover:bg-primary-500/10 text-surface-400 hover:text-primary-400'}`}>
                        {u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                      </button>
                      <button onClick={() => handleDelete(u._id)}
                        className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-500 hover:text-red-400 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-surface-500">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
