import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { orderAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Phone, MapPin, Package, Clock, CheckCircle, Truck, ChevronLeft } from 'lucide-react';
import toast from 'react-hot-toast';

// Fix Leaflet default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const farmerIcon = new L.DivIcon({
  html: `<div style="background:#22c55e;width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4)"><span style="transform:rotate(45deg);display:block;text-align:center;line-height:26px;font-size:14px">🌾</span></div>`,
  className: '', iconSize: [32, 32], iconAnchor: [16, 32],
});
const driverIcon = new L.DivIcon({
  html: `<div style="background:#f97316;width:36px;height:36px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;font-size:18px">🏍️</div>`,
  className: '', iconSize: [36, 36], iconAnchor: [18, 18],
});
const homeIcon = new L.DivIcon({
  html: `<div style="background:#3b82f6;width:32px;height:32px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:16px">🏠</div>`,
  className: '', iconSize: [32, 32], iconAnchor: [16, 16],
});

function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0) {
      map.fitBounds(positions, { padding: [40, 40] });
    }
  }, [positions.length]);
  return null;
}

const STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed', icon: '📦', desc: 'Your order has been received' },
  { key: 'confirmed', label: 'Confirmed', icon: '✅', desc: 'Farmer confirmed your order' },
  { key: 'preparing', label: 'Preparing', icon: '⚙️', desc: 'Product being packed' },
  { key: 'ready', label: 'Ready', icon: '📋', desc: 'Ready for pickup' },
  { key: 'picked', label: 'Picked Up', icon: '🚗', desc: 'Driver picked up your order' },
  { key: 'in_transit', label: 'On the Way', icon: '🏍️', desc: 'Driver heading to you' },
  { key: 'delivered', label: 'Delivered', icon: '🎉', desc: 'Order delivered!' },
];

export default function OrderTracking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { joinOrderRoom, leaveOrderRoom, on } = useSocket();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [driverPos, setDriverPos] = useState(null);

  useEffect(() => {
    orderAPI.getById(id).then(setOrder).catch(() => toast.error('Order not found')).finally(() => setLoading(false));
    joinOrderRoom(id);

    const unsub1 = on('order:status', (updated) => {
      if (updated._id === id || updated._id?.toString() === id) {
        setOrder(updated);
        toast.success(`Order status: ${updated.status.replace('_', ' ')} 📦`);
      }
    });
    const unsub2 = on('delivery:location', ({ lat, lng }) => {
      setDriverPos([lat, lng]);
    });

    return () => {
      leaveOrderRoom(id);
      unsub1?.();
      unsub2?.();
    };
  }, [id]);

  if (loading) return <LoadingSpinner message="Loading order tracking..." />;
  if (!order) return <div className="page-content text-center py-20 text-surface-400">Order not found</div>;

  const statusOrder = ['pending', 'confirmed', 'preparing', 'ready', 'picked', 'in_transit', 'delivered'];
  const currentIdx = statusOrder.indexOf(order.status);

  const farmerCoords = order.items?.[0]?.farmer?.location?.coordinates;
  const deliveryCoords = order.deliveryAddress?.coordinates;
  const mapCenter = farmerCoords ? [farmerCoords[1], farmerCoords[0]] : [12.9716, 77.5946];

  const positions = [];
  if (farmerCoords) positions.push([farmerCoords[1], farmerCoords[0]]);
  if (driverPos) positions.push(driverPos);
  if (deliveryCoords) positions.push([deliveryCoords[1], deliveryCoords[0]]);

  return (
    <div className="page-content">
      <div className="flex items-center gap-3 mb-6 animate-fade-in">
        <button onClick={() => navigate('/my-orders')} className="btn-ghost pl-0 flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <div>
          <h1 className="text-xl font-bold text-white">Track Order #{order.orderNumber}</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <StatusBadge status={order.status} />
            {order.paymentStatus === 'paid' && <span className="text-[10px] text-primary-400 font-medium">✓ Paid</span>}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Map */}
        <div className="animate-fade-in">
          <div className="glass-card overflow-hidden" style={{ height: '400px' }}>
            <MapContainer center={mapCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              {farmerCoords && (
                <Marker position={[farmerCoords[1], farmerCoords[0]]} icon={farmerIcon}>
                  <Popup><strong>Pickup: {order.items?.[0]?.farmer?.name}</strong></Popup>
                </Marker>
              )}
              {deliveryCoords && (
                <Marker position={[deliveryCoords[1], deliveryCoords[0]]} icon={homeIcon}>
                  <Popup><strong>Delivery: Your Location</strong><br />{order.deliveryAddress?.address}</Popup>
                </Marker>
              )}
              {driverPos && (
                <Marker position={driverPos} icon={driverIcon}>
                  <Popup><strong>Driver: {order.driver?.name}</strong><br />En route to you</Popup>
                </Marker>
              )}
              {positions.length > 1 && (
                <Polyline positions={positions} color="#22c55e" weight={3} opacity={0.7} dashArray="6,8" />
              )}
              {farmerCoords && (
                <Circle center={[farmerCoords[1], farmerCoords[0]]} radius={200} color="#22c55e" fillOpacity={0.05} />
              )}
              {positions.length > 0 && <FitBounds positions={positions} />}
            </MapContainer>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mt-2 text-xs text-surface-400 px-1">
            <span>🌾 Farmer pickup</span>
            <span>🏍️ Driver</span>
            <span>🏠 Your location</span>
          </div>

          {/* Driver info */}
          {order.driver && (
            <div className="glass-card p-4 mt-3 flex items-center gap-3 animate-fade-in">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-800 flex-shrink-0">
                {order.driver.avatar ? (
                  <img src={order.driver.avatar} alt={order.driver.name} className="w-full h-full object-cover" />
                ) : <div className="w-full h-full flex items-center justify-center text-2xl">🏍️</div>}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-white">{order.driver.name}</p>
                <p className="text-xs text-surface-400">{order.driver.vehicleDetails?.vehicleType} · {order.driver.vehicleDetails?.vehicleNumber}</p>
              </div>
              <a href={`tel:${order.driver.phone}`} className="btn-secondary px-3 py-2">
                <Phone className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>

        {/* Tracking Timeline */}
        <div className="space-y-4 animate-fade-in stagger-2">
          {/* Order Info */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-white mb-3 flex items-center gap-2"><Package className="w-4 h-4 text-primary-400" />Order Details</h3>
            <div className="space-y-2 text-sm">
              {order.items?.map((item) => (
                <div key={item._id} className="flex items-center gap-3">
                  {item.image && <img src={item.image} alt={item.cropName} className="w-10 h-10 rounded-lg object-cover" />}
                  <div className="flex-1">
                    <p className="text-white font-medium">{item.cropName}</p>
                    <p className="text-surface-400 text-xs">{item.quantity} {item.unit || 'kg'} × ₹{item.pricePerKg}</p>
                  </div>
                  <span className="text-white font-semibold">₹{item.subtotal}</span>
                </div>
              ))}
              <div className="border-t border-white/[0.06] pt-2 flex justify-between font-bold text-white">
                <span>Total</span><span className="text-primary-400">₹{order.finalAmount}</span>
              </div>
            </div>
          </div>

          {/* Status Timeline */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-white mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-primary-400" />Delivery Progress</h3>
            <div className="space-y-1">
              {STATUS_STEPS.map((step, idx) => {
                if (step.key === 'preparing' || step.key === 'ready') return null; // simplify
                const stepIdx = statusOrder.indexOf(step.key);
                const done = stepIdx <= currentIdx && order.status !== 'cancelled';
                const current = stepIdx === currentIdx;
                return (
                  <div key={step.key} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm border-2 transition-all ${
                        done ? 'bg-primary-500 border-primary-500 text-white' :
                        current ? 'border-primary-500 bg-primary-500/10 text-primary-400 animate-pulse-green' :
                        'border-surface-700 bg-surface-800 text-surface-500'
                      }`}>
                        {done ? '✓' : step.icon}
                      </div>
                      {idx < STATUS_STEPS.filter(s => s.key !== 'preparing' && s.key !== 'ready').length - 1 && (
                        <div className={`w-0.5 h-6 mt-1 ${done ? 'bg-primary-500/50' : 'bg-surface-700'}`} />
                      )}
                    </div>
                    <div className="pb-5">
                      <p className={`text-sm font-semibold ${done ? 'text-white' : current ? 'text-primary-400' : 'text-surface-500'}`}>{step.label}</p>
                      <p className={`text-xs mt-0.5 ${done ? 'text-surface-400' : 'text-surface-600'}`}>{step.desc}</p>
                      {done && order.statusHistory?.find(h => h.status === step.key) && (
                        <p className="text-[10px] text-surface-600 mt-0.5">
                          {new Date(order.statusHistory.find(h => h.status === step.key).timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Delivery address */}
          <div className="glass-card p-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-white mb-0.5">Delivery Address</p>
                <p className="text-xs text-surface-400">{order.deliveryAddress?.address}, {order.deliveryAddress?.city}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
