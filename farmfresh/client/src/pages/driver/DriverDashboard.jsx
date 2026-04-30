import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useLocation as useGPS } from '../../context/LocationContext';
import { orderAPI } from '../../services/api';
import StatsCard from '../../components/StatsCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Navigation, MapPin, Package, Phone } from 'lucide-react';
import toast from 'react-hot-toast';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const driverIcon = new L.DivIcon({
  html: `<div style="background:#f97316;width:40px;height:40px;border-radius:50%;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;font-size:20px">🏍️</div>`,
  className: '', iconSize: [40, 40], iconAnchor: [20, 20],
});
const homeIcon = new L.DivIcon({
  html: `<div style="background:#3b82f6;width:32px;height:32px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:16px">🏠</div>`,
  className: '', iconSize: [32, 32], iconAnchor: [16, 16],
});

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => { if (lat && lng) map.setView([lat, lng], 14); }, [lat, lng]);
  return null;
}

export default function DriverDashboard() {
  const { user } = useAuth();
  const { location } = useGPS();
  const { broadcastDriverLocation, on } = useSocket();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeDelivery, setActiveDelivery] = useState(null);
  const broadcastRef = useRef(null);

  useEffect(() => {
    loadOrders();
    const unsub = on('order:status', (updated) => {
      setOrders((prev) => prev.map((o) => o._id === updated._id ? updated : o));
    });
    return unsub;
  }, []);

  // GPS broadcast for active delivery
  useEffect(() => {
    if (activeDelivery && location) {
      if (broadcastRef.current) clearInterval(broadcastRef.current);
      broadcastRef.current = setInterval(() => {
        broadcastDriverLocation(activeDelivery._id, location.lat, location.lng);
      }, 5000);
    } else {
      if (broadcastRef.current) clearInterval(broadcastRef.current);
    }
    return () => { if (broadcastRef.current) clearInterval(broadcastRef.current); };
  }, [activeDelivery, location]);

  const loadOrders = async () => {
    try {
      const myOrders = await orderAPI.getMyOrders();
      setOrders(myOrders);
      const active = myOrders.find((o) => ['picked', 'in_transit'].includes(o.status));
      setActiveDelivery(active || null);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const handleUpdateStatus = async (orderId, status) => {
    try {
      await orderAPI.updateStatus(orderId, { status });
      toast.success(`Status updated: ${status.replace('_', ' ')}`);
      loadOrders();
    } catch (err) { toast.error(err.message); }
  };

  if (loading) return <LoadingSpinner />;

  const active = orders.filter((o) => ['picked', 'in_transit'].includes(o.status));
  const delivered = orders.filter((o) => o.status === 'delivered');
  const earnings = delivered.reduce((s, o) => s + (o.deliveryFee || 20), 0);
  const todayDelivered = delivered.filter((o) => new Date(o.deliveredAt).toDateString() === new Date().toDateString()).length;

  const deliveryCoords = activeDelivery?.deliveryAddress?.coordinates;
  const mapCenter = location ? [location.lat, location.lng] : [12.9716, 77.5946];

  return (
    <div className="page-content">
      <div className="flex items-center justify-between mb-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-white">Driver Dashboard 🚗</h1>
          <p className="text-surface-400 text-sm">{user.vehicleDetails?.vehicleType} · {user.vehicleDetails?.vehicleNumber}</p>
        </div>
        {location && (
          <div className="flex items-center gap-1.5 text-xs text-primary-400 bg-primary-500/10 px-3 py-1.5 rounded-xl border border-primary-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-pulse" />
            GPS Active
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="animate-fade-in stagger-1"><StatsCard title="Total Earnings" value={`₹${earnings.toLocaleString('en-IN')}`} icon="💰" color="primary" /></div>
        <div className="animate-fade-in stagger-2"><StatsCard title="Active" value={active.length} icon="🚗" color="accent" /></div>
        <div className="animate-fade-in stagger-3"><StatsCard title="Delivered Today" value={todayDelivered} icon="✅" color="green" /></div>
        <div className="animate-fade-in stagger-4"><StatsCard title="Total Completed" value={delivered.length} icon="📋" color="blue" /></div>
      </div>

      {/* Live Map */}
      {(activeDelivery || location) && (
        <div className="glass-card overflow-hidden mb-6 animate-fade-in">
          <div className="p-4 border-b border-white/[0.06] flex items-center justify-between">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Navigation className="w-4 h-4 text-primary-400" />
              {activeDelivery ? 'Active Delivery Map' : 'Your Location'}
            </h3>
            {activeDelivery && (
              <div className="flex items-center gap-1.5 text-xs text-accent-400">
                <div className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />
                Broadcasting location
              </div>
            )}
          </div>
          <div style={{ height: '320px' }}>
            <MapContainer center={mapCenter} zoom={14} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
              {location && (
                <Marker position={[location.lat, location.lng]} icon={driverIcon}>
                  <Popup><strong>You are here</strong><br />Accuracy: ±{Math.round(location.accuracy || 0)}m</Popup>
                </Marker>
              )}
              {deliveryCoords && (
                <Marker position={[deliveryCoords[1], deliveryCoords[0]]} icon={homeIcon}>
                  <Popup><strong>Delivery: {activeDelivery?.consumer?.name}</strong><br />{activeDelivery?.deliveryAddress?.address}</Popup>
                </Marker>
              )}
              {location && <RecenterMap lat={location.lat} lng={location.lng} />}
            </MapContainer>
          </div>
          {activeDelivery && (
            <div className="p-4 bg-surface-800/50 flex items-center justify-between">
              <div>
                <p className="text-sm text-white font-semibold">Delivering to: {activeDelivery.consumer?.name}</p>
                <p className="text-xs text-surface-400">{activeDelivery.deliveryAddress?.address}, {activeDelivery.deliveryAddress?.city}</p>
              </div>
              <div className="flex gap-2">
                <a href={`tel:${activeDelivery.consumer?.phone}`} className="btn-secondary px-3 py-2 text-xs">
                  <Phone className="w-3.5 h-3.5" />
                </a>
                <button onClick={() => handleUpdateStatus(activeDelivery._id, 'delivered')} className="btn-primary text-xs px-3 py-2">
                  ✅ Mark Delivered
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Deliveries */}
      <div className="animate-fade-in">
        <h2 className="section-title">Active Deliveries ({active.length})</h2>
        {active.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <Package className="w-12 h-12 text-surface-600 mx-auto mb-3" />
            <p className="text-surface-400">No active deliveries. Check available pickups!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {active.map((order) => (
              <div key={order._id} className="glass-card p-5 border border-accent-500/10 animate-fade-in">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-bold text-white">#{order.orderNumber}</p>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="text-primary-400 font-bold">₹{order.deliveryFee || 20} <span className="text-xs text-surface-400">fee</span></p>
                </div>
                <div className="text-xs text-surface-400 space-y-1 mb-3">
                  <div className="flex items-center gap-1.5"><MapPin className="w-3 h-3 text-accent-400" />Pickup: {order.items?.[0]?.farmer?.location?.city}</div>
                  <div className="flex items-center gap-1.5"><MapPin className="w-3 h-3 text-blue-400" />Drop: {order.deliveryAddress?.city} — {order.consumer?.name}</div>
                </div>
                <div className="flex gap-2">
                  {order.status === 'picked' && (
                    <button onClick={() => handleUpdateStatus(order._id, 'in_transit')} className="btn-primary flex-1 text-xs py-2">🏍️ Start Transit</button>
                  )}
                  {order.status === 'in_transit' && (
                    <button onClick={() => handleUpdateStatus(order._id, 'delivered')} className="btn-primary flex-1 text-xs py-2">✅ Mark Delivered</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
