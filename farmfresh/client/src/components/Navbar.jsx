import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSocket } from '../context/SocketContext';
import { notificationAPI } from '../services/api';
import {
  ShoppingCart, Bell, Menu, X, LogOut, User, MapPin,
  Leaf, BarChart2, Truck, Package, Users, Settings,
  ChevronDown, Wifi, WifiOff,
} from 'lucide-react';

const roleRoutes = {
  farmer: [
    { to: '/farmer', label: 'Dashboard', icon: BarChart2 },
    { to: '/farmer/product', label: 'My Product', icon: Leaf },
    { to: '/farmer/orders', label: 'Orders', icon: Package },
    { to: '/farmer/earnings', label: 'Earnings', icon: '₹' },
  ],
  consumer: [
    { to: '/marketplace', label: 'Marketplace', icon: Leaf },
    { to: '/bulk-orders', label: 'Community', icon: Users },
    { to: '/my-orders', label: 'My Orders', icon: Package },
  ],
  driver: [
    { to: '/driver', label: 'Dashboard', icon: BarChart2 },
    { to: '/driver/available', label: 'Available Jobs', icon: Package },
    { to: '/driver/history', label: 'History', icon: '📋' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: BarChart2 },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/orders', label: 'Orders', icon: Package },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
  helper: [
    { to: '/helper', label: 'Dashboard', icon: BarChart2 },
    { to: '/helper/farmers', label: 'My Farmers', icon: Leaf },
  ],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const { connected, on } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    const unsub = on('notification:new', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((c) => c + 1);
    });
    return unsub;
  }, [on]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadNotifications = async () => {
    try {
      const { notifications: n, unreadCount: c } = await notificationAPI.getAll();
      setNotifications(n);
      setUnreadCount(c);
    } catch {}
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationAPI.markRead(id);
      setNotifications((prev) => prev.map((n) => n._id === id ? { ...n, read: true } : n));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  const handleLogout = () => { logout(); navigate('/login'); };
  const links = roleRoutes[user?.role] || [];

  const roleColors = {
    farmer: 'text-primary-400 bg-primary-500/10',
    consumer: 'text-blue-400 bg-blue-500/10',
    driver: 'text-accent-400 bg-accent-500/10',
    admin: 'text-purple-400 bg-purple-500/10',
    helper: 'text-yellow-400 bg-yellow-500/10',
  };

  return (
    <nav className="sticky top-0 z-50 bg-surface-950/90 backdrop-blur-md border-b border-white/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 bg-primary-500/20 rounded-xl flex items-center justify-center group-hover:bg-primary-500/30 transition-colors">
              <Leaf className="w-4.5 h-4.5 text-primary-400" />
            </div>
            <span className="text-lg font-bold gradient-text hidden sm:block">FarmFresh</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {links.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to || location.pathname.startsWith(to + '/');
              return (
                <Link key={to} to={to}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    active ? 'bg-primary-500/10 text-primary-400' : 'text-surface-400 hover:text-white hover:bg-white/5'
                  }`}>
                  {typeof Icon === 'string' ? <span className="text-base">{Icon}</span> : <Icon className="w-4 h-4" />}
                  {label}
                </Link>
              );
            })}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Connection indicator */}
            <div className={`hidden sm:flex items-center gap-1 text-xs ${connected ? 'text-primary-400' : 'text-surface-500'}`}>
              {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            </div>

            {/* Cart (consumer only) */}
            {user?.role === 'consumer' && (
              <Link to="/cart" className="relative p-2 rounded-lg hover:bg-white/5 transition-colors">
                <ShoppingCart className="w-5 h-5 text-surface-400 hover:text-white transition-colors" />
                {totalItems > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-primary-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {totalItems > 9 ? '9+' : totalItems}
                  </span>
                )}
              </Link>
            )}

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-lg hover:bg-white/5 transition-colors">
                <Bell className="w-5 h-5 text-surface-400 hover:text-white transition-colors" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 glass-card border border-white/10 shadow-2xl animate-slide-down z-50">
                  <div className="flex items-center justify-between p-4 border-b border-white/[0.06]">
                    <h3 className="font-bold text-white">Notifications</h3>
                    {unreadCount > 0 && (
                      <button onClick={handleMarkAllRead} className="text-xs text-primary-400 hover:text-primary-300">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-surface-500 text-sm">No notifications</div>
                    ) : (
                      notifications.map((n) => (
                        <button key={n._id} onClick={() => handleMarkRead(n._id)}
                          className={`w-full text-left p-3.5 hover:bg-white/5 transition-colors border-b border-white/[0.04] last:border-0 ${!n.read ? 'bg-primary-500/5' : ''}`}>
                          <div className="flex items-start gap-3">
                            <span className="text-xl mt-0.5 flex-shrink-0">{n.icon}</span>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${!n.read ? 'text-white' : 'text-surface-300'}`}>{n.title}</p>
                              <p className="text-xs text-surface-500 mt-0.5 truncate">{n.message}</p>
                              <p className="text-[10px] text-surface-600 mt-1">{new Date(n.createdAt).toLocaleTimeString()}</p>
                            </div>
                            {!n.read && <div className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-1.5" />}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-white/5 transition-colors">
                <div className="w-7 h-7 rounded-lg overflow-hidden bg-surface-800 flex-shrink-0">
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-surface-400 text-xs font-bold">
                      {user?.name?.[0]?.toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-white leading-tight">{user?.name?.split(' ')[0]}</p>
                  <p className={`text-[10px] capitalize px-1 rounded font-medium ${roleColors[user?.role]}`}>{user?.role}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-surface-500 hidden sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 glass-card border border-white/10 shadow-2xl animate-slide-down z-50">
                  <div className="p-3 border-b border-white/[0.06]">
                    <p className="text-sm font-semibold text-white">{user?.name}</p>
                    <p className="text-xs text-surface-400 mt-0.5">{user?.phone}</p>
                  </div>
                  <div className="p-1">
                    <Link to="/profile" onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/5 text-sm text-surface-300 hover:text-white transition-colors">
                      <User className="w-4 h-4" /> My Profile
                    </Link>
                    <button onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-red-500/10 text-sm text-red-400 transition-colors">
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile menu toggle */}
            <button onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-white/5 transition-colors">
              {mobileOpen ? <X className="w-5 h-5 text-white" /> : <Menu className="w-5 h-5 text-surface-400" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileOpen && (
          <div className="md:hidden pb-4 border-t border-white/[0.06] pt-3 animate-slide-down">
            {links.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium mb-1 transition-all ${
                  location.pathname === to ? 'bg-primary-500/10 text-primary-400' : 'text-surface-400 hover:text-white hover:bg-white/5'
                }`}>
                {typeof Icon === 'string' ? <span>{Icon}</span> : <Icon className="w-4 h-4" />}
                {label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
