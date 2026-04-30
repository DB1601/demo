import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { bulkOrderAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Users, Clock, Zap, Calendar, CheckCircle2, CreditCard, Smartphone, Banknote, X, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const TABS = ['Available', 'My Orders'];

export default function BulkOrders() {
  const { user } = useAuth();
  const [tab, setTab] = useState('Available');
  const [bulkOrders, setBulkOrders] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState(null);
  const [joinQty, setJoinQty] = useState(1);
  const [selectedJoin, setSelectedJoin] = useState(null);
  const [payModal, setPayModal] = useState(null); // { order, participant }
  const [payMethod, setPayMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [paying, setPaying] = useState(false);
  const [paidOrder, setPaidOrder] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [all, my] = await Promise.all([bulkOrderAPI.getAll(), bulkOrderAPI.getMy()]);
      setBulkOrders(all);
      setMyOrders(my);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleJoin = async (order) => {
    if (joinQty <= 0) return toast.error('Enter valid quantity');
    setJoiningId(order._id);
    try {
      await bulkOrderAPI.join(order._id, { quantity: parseFloat(joinQty) });
      toast.success('Joined group order! 🎉');
      await load();
      setSelectedJoin(null);
    } catch (err) { toast.error(err.message); }
    finally { setJoiningId(null); }
  };

  const openPayModal = (order) => {
    const participant = order.participants?.find(p =>
      (p.user?._id || p.user) === user._id || p.user?.toString() === user._id
    );
    setPayModal({ order, participant });
    setPayMethod('upi');
    setUpiId('');
  };

  const handlePay = async () => {
    if (payMethod === 'upi' && !upiId.trim()) return toast.error('Enter UPI ID');
    setPaying(true);
    try {
      const res = await bulkOrderAPI.pay(payModal.order._id, {
        paymentMethod: payMethod,
        upiId: upiId || undefined,
      });
      setPaidOrder(res.order);
      setPayModal(null);
      toast.success('Payment successful! 🎉');
      await load();
    } catch (err) { toast.error(err.message || 'Payment failed'); }
    finally { setPaying(false); }
  };

  if (loading) return <LoadingSpinner message="Loading community orders..." />;

  const OrderCard = ({ order, isMyOrder }) => {
    const progress = Math.min(100, (order.currentQuantity / order.targetQuantity) * 100);
    const deadline = new Date(order.deadline);
    const hoursLeft = Math.max(0, Math.round((deadline - Date.now()) / 3600000));
    const participant = order.participants?.find(p =>
      (p.user?._id || p.user)?.toString() === user._id?.toString()
    );
    const alreadyJoined = !!participant;
    const isUnlocked = order.status === 'unlocked' || progress >= 100;
    const isPaid = participant?.paid;
    const isExpanded = selectedJoin === order._id;

    return (
      <div className={`glass-card overflow-hidden flex flex-col transition-all hover:border-purple-500/20
        ${isUnlocked ? 'border-primary-500/20' : ''}`}>
        {/* Image */}
        <div className="h-40 relative overflow-hidden bg-surface-800 flex-shrink-0">
          {order.image
            ? <img src={order.image} alt={order.cropName} className="w-full h-full object-cover" />
            : <div className="w-full h-full flex items-center justify-center text-5xl">🌾</div>}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          {/* Status badge */}
          <div className="absolute top-2 left-2 flex gap-1">
            {isUnlocked
              ? <span className="flex items-center gap-1 bg-black/80 text-primary-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-primary-500/30">🔓 Unlocked</span>
              : <span className="flex items-center gap-1 bg-black/80 text-purple-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-purple-500/30">⚡ Active</span>}
          </div>
          {hoursLeft > 0 && hoursLeft < 24 && (
            <div className="absolute top-2 right-2 flex items-center gap-1 bg-red-500/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-lg">
              <Clock className="w-2.5 h-2.5" /> {hoursLeft}h left
            </div>
          )}
        </div>

        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-bold text-white mb-0.5">{order.cropName}</h3>
          <p className="text-xs text-surface-400 line-clamp-2 mb-3">{order.description}</p>

          {/* Price */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl font-bold text-white">₹{order.bulkPrice}</span>
            <span className="text-sm text-surface-500 line-through">₹{order.originalPrice}</span>
            <span className="text-[10px] font-semibold bg-black/80 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full">
              Save ₹{order.savings?.toFixed(0)}/kg
            </span>
          </div>

          {/* Progress bar */}
          <div className="mb-3">
            <div className="flex justify-between text-xs text-surface-400 mb-1.5">
              <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {order.participants?.length || 0} joined</span>
              <span>{order.currentQuantity}/{order.targetQuantity} kg</span>
            </div>
            <div className="w-full bg-surface-800 rounded-full h-2.5 overflow-hidden">
              <div className={`h-2.5 rounded-full transition-all duration-700 ${isUnlocked ? 'bg-primary-500' : 'bg-gradient-to-r from-purple-500 to-primary-500'}`}
                style={{ width: `${progress}%` }} />
            </div>
            <p className={`text-[10px] mt-1 font-medium ${isUnlocked ? 'text-primary-400' : 'text-surface-500'}`}>
              {isUnlocked ? '✅ Goal reached! Ready for payment.' : `${Math.round(progress)}% of target reached`}
            </p>
          </div>

          {/* Deadline */}
          <div className="flex items-center gap-1.5 text-xs text-surface-400 mb-4">
            <Calendar className="w-3 h-3" />
            {deadline.toLocaleDateString('en-IN')} · {hoursLeft > 0 ? `${hoursLeft}h left` : 'Expired'}
          </div>

          {/* My share (if joined) */}
          {alreadyJoined && participant && (
            <div className={`p-3 rounded-xl mb-3 border text-xs space-y-1
              ${isPaid ? 'bg-primary-500/10 border-primary-500/20' : 'bg-purple-500/5 border-purple-500/15'}`}>
              <p className="font-semibold text-white">My Share</p>
              <div className="flex justify-between"><span className="text-surface-400">Quantity</span><span className="text-white">{participant.quantity} kg</span></div>
              <div className="flex justify-between"><span className="text-surface-400">Amount</span><span className="text-white font-bold">₹{participant.amountDue?.toFixed(0)}</span></div>
              <div className="flex justify-between"><span className="text-surface-400">Status</span>
                <span className={isPaid ? 'text-primary-400 font-semibold' : 'text-yellow-400'}>
                  {isPaid ? '✓ Paid' : 'Pending payment'}
                </span>
              </div>
            </div>
          )}

          {/* CTA */}
          <div className="mt-auto">
            {isPaid ? (
              <div className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Payment Complete
              </div>
            ) : isUnlocked && alreadyJoined ? (
              <button onClick={() => openPayModal(order)}
                className="btn-primary w-full py-2.5 text-sm">
                <CreditCard className="w-4 h-4" /> Pay ₹{participant?.amountDue?.toFixed(0)} Now
              </button>
            ) : alreadyJoined ? (
              <div className="flex items-center justify-center gap-2 py-2 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold">
                ✓ Joined — waiting for goal to be reached
              </div>
            ) : order.status === 'active' && hoursLeft > 0 ? (
              isExpanded ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input type="number" value={joinQty} onChange={e => setJoinQty(e.target.value)}
                      placeholder="Qty (kg)" className="input-field text-center py-2 flex-1" min="0.5" step="0.5" />
                    <span className="text-xs text-surface-400 whitespace-nowrap">
                      = <span className="text-white font-bold">₹{(joinQty * order.bulkPrice).toFixed(0)}</span>
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleJoin(order)} disabled={joiningId === order._id}
                      className="btn-primary flex-1 py-2 text-xs">
                      {joiningId === order._id ? '...' : 'Confirm Join ⚡'}
                    </button>
                    <button onClick={() => setSelectedJoin(null)} className="btn-secondary px-3 py-2 text-xs">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setSelectedJoin(order._id)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/25 text-purple-400 font-semibold text-sm transition-all">
                  <Zap className="w-4 h-4" /> Join Group Order
                </button>
              )
            ) : (
              <div className="text-center text-xs text-surface-500 py-2">
                {order.status === 'unlocked' ? '🔓 Unlocked — processing' : 'Order closed'}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="page-content">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-white">Community Orders ⚡</h1>
          <p className="text-surface-400 text-sm mt-1">Join group purchases for better prices from local farmers</p>
        </div>
      </div>

      {/* How it works banner */}
      <div className="glass-card p-5 mb-6 bg-gradient-to-r from-purple-500/5 to-transparent border-purple-500/10 animate-fade-in">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <Zap className="w-5 h-5 text-purple-400" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-white mb-2">How Community Orders Work</h3>
            <div className="grid grid-cols-3 gap-3 text-xs text-surface-400">
              {[
                { icon: '1️⃣', text: 'Join a group order & set your quantity' },
                { icon: '2️⃣', text: 'Goal is reached when enough people join' },
                { icon: '3️⃣', text: 'Pay your share and receive the product!' },
              ].map(s => (
                <div key={s.icon} className="flex items-start gap-2">
                  <span className="text-base">{s.icon}</span>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-surface-900 rounded-xl mb-6 w-fit animate-fade-in">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${tab === t ? 'bg-surface-700 text-white' : 'text-surface-400 hover:text-white'}`}>
            {t}
            {t === 'My Orders' && myOrders.length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 text-[10px] bg-primary-500/20 text-primary-400 rounded-full">{myOrders.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Grid */}
      {tab === 'Available' ? (
        bulkOrders.length === 0 ? (
          <div className="glass-card p-16 text-center">
            <div className="text-6xl mb-4">⚡</div>
            <h3 className="text-xl font-bold text-white mb-2">No community orders yet</h3>
            <p className="text-surface-400 mb-6">Browse the marketplace and start a community order!</p>
            <Link to="/marketplace" className="btn-primary">Browse Marketplace</Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {bulkOrders.map((o, i) => (
              <div key={o._id} className="animate-fade-in" style={{ animationDelay: `${i * 0.06}s` }}>
                <OrderCard order={o} />
              </div>
            ))}
          </div>
        )
      ) : (
        myOrders.length === 0 ? (
          <div className="glass-card p-16 text-center">
            <div className="text-6xl mb-4">📦</div>
            <h3 className="text-xl font-bold text-white mb-2">No orders joined yet</h3>
            <p className="text-surface-400 mb-6">Join a community order from the Available tab!</p>
            <button onClick={() => setTab('Available')} className="btn-primary">View Available Orders</button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myOrders.map((o, i) => (
              <div key={o._id} className="animate-fade-in" style={{ animationDelay: `${i * 0.06}s` }}>
                <OrderCard order={o} isMyOrder />
              </div>
            ))}
          </div>
        )
      )}

      {/* ─── Payment Modal ─── */}
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => !paying && setPayModal(null)} />
          <div className="relative glass-card p-6 max-w-sm w-full animate-scale-in">
            <button onClick={() => setPayModal(null)} disabled={paying}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-white/5 text-surface-400">
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 bg-primary-500/15 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CreditCard className="w-7 h-7 text-primary-400" />
            </div>
            <h3 className="text-lg font-bold text-white text-center mb-1">Complete Payment</h3>
            <p className="text-surface-400 text-sm text-center mb-5">
              Pay your share for <span className="text-white font-semibold">{payModal.order.cropName}</span>
            </p>

            {/* Amount summary */}
            <div className="p-3 bg-surface-800/60 rounded-xl mb-5 space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-surface-400">Quantity</span><span className="text-white">{payModal.participant?.quantity} kg</span></div>
              <div className="flex justify-between"><span className="text-surface-400">Bulk price</span><span className="text-white">₹{payModal.order.bulkPrice}/kg</span></div>
              <div className="flex justify-between border-t border-white/[0.06] pt-1.5 font-bold"><span className="text-surface-300">Total</span><span className="text-primary-400 text-base">₹{payModal.participant?.amountDue?.toFixed(0)}</span></div>
            </div>

            {/* Payment method selector */}
            <p className="text-xs font-semibold text-surface-400 mb-2">Payment Method</p>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { id: 'upi', label: 'UPI', icon: <Smartphone className="w-4 h-4" /> },
                { id: 'card', label: 'Card', icon: <CreditCard className="w-4 h-4" /> },
                { id: 'cod', label: 'Cash', icon: <Banknote className="w-4 h-4" /> },
              ].map(m => (
                <button key={m.id} onClick={() => setPayMethod(m.id)}
                  className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border text-xs font-semibold transition-all
                    ${payMethod === m.id ? 'bg-primary-500/15 border-primary-500/30 text-primary-400' : 'border-white/[0.06] text-surface-400 hover:border-white/15'}`}>
                  {m.icon}{m.label}
                </button>
              ))}
            </div>

            {payMethod === 'upi' && (
              <div className="form-group mb-4">
                <label className="form-label">UPI ID</label>
                <input value={upiId} onChange={e => setUpiId(e.target.value)}
                  placeholder="yourname@upi" className="input-field" />
              </div>
            )}
            {payMethod === 'card' && (
              <div className="p-3 bg-surface-800/50 rounded-xl mb-4 text-xs text-surface-400 text-center">
                <Lock className="w-4 h-4 mx-auto mb-1 text-primary-400" />
                Demo mode — card payment simulated
              </div>
            )}
            {payMethod === 'cod' && (
              <div className="p-3 bg-yellow-500/5 border border-yellow-500/15 rounded-xl mb-4 text-xs text-yellow-400">
                ⚠️ Pay cash to the delivery agent when product is delivered.
              </div>
            )}

            <button onClick={handlePay} disabled={paying}
              className="btn-primary w-full py-3">
              {paying
                ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Processing...</span>
                : <><Lock className="w-4 h-4" /> Pay ₹{payModal.participant?.amountDue?.toFixed(0)} Securely</>}
            </button>
          </div>
        </div>
      )}

      {/* ─── Success Modal ─── */}
      {paidOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setPaidOrder(null)} />
          <div className="relative glass-card p-8 max-w-sm w-full text-center animate-scale-in">
            <CheckCircle2 className="w-16 h-16 text-primary-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Payment Successful! 🎉</h2>
            <p className="text-surface-400 text-sm mb-5">
              Your order <span className="text-white font-mono font-bold">#{paidOrder.orderNumber}</span> has been confirmed.
            </p>
            <div className="p-3 bg-surface-800/60 rounded-xl text-left text-sm space-y-1 mb-6">
              <div className="flex justify-between"><span className="text-surface-400">Amount Paid</span><span className="text-primary-400 font-bold">₹{paidOrder.finalAmount?.toFixed(0)}</span></div>
              <div className="flex justify-between"><span className="text-surface-400">Status</span><span className="text-white">Confirmed ✓</span></div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setPaidOrder(null)} className="btn-secondary flex-1">Close</button>
              <Link to="/orders" className="btn-primary flex-1 flex items-center justify-center gap-2">
                Track Order <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
