import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { SocketProvider } from './context/SocketContext';
import { CartProvider } from './context/CartContext';
import LocationGate from './components/LocationGate';
import Navbar from './components/Navbar';
import ChatBot from './components/ChatBot';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Shared
import Profile from './pages/Profile';

// Consumer
import Marketplace from './pages/consumer/Marketplace';
import ProductDetail from './pages/consumer/ProductDetail';
import Cart from './pages/consumer/Cart';
import Checkout from './pages/consumer/Checkout';
import MyOrders from './pages/consumer/MyOrders';
import OrderTracking from './pages/consumer/OrderTracking';
import BulkOrders from './pages/consumer/BulkOrders';

// Farmer
import FarmerDashboard from './pages/farmer/FarmerDashboard';
import AddProduct from './pages/farmer/AddProduct';
import FarmerOrders from './pages/farmer/FarmerOrders';
import FarmerEarnings from './pages/farmer/FarmerEarnings';

// Driver
import DriverDashboard from './pages/driver/DriverDashboard';
import AvailablePickups from './pages/driver/AvailablePickups';
import DriverHistory from './pages/driver/DriverHistory';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsers from './pages/admin/ManageUsers';
import ManageOrders from './pages/admin/ManageOrders';
import AdminSettings from './pages/admin/AdminSettings';

// Helper
import HelperDashboard from './pages/helper/HelperDashboard';
import MyFarmers from './pages/helper/MyFarmers';
import HelperAddProduct from './pages/helper/HelperAddProduct';
import HelperRegisterFarmer from './pages/helper/HelperRegisterFarmer';


// Protected route wrapper
function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

// Home redirect based on role
function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const redirects = { farmer: '/farmer', consumer: '/marketplace', driver: '/driver', admin: '/admin', helper: '/helper' };
  return <Navigate to={redirects[user.role] || '/marketplace'} replace />;
}

// Layout with Navbar
function AppLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      <ChatBot />
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected routes (wrapped in LocationGate) */}
        <Route path="/" element={<ProtectedRoute><LocationGate><AppLayout><HomeRedirect /></AppLayout></LocationGate></ProtectedRoute>} />

        <Route path="/profile" element={<ProtectedRoute><LocationGate><AppLayout><Profile /></AppLayout></LocationGate></ProtectedRoute>} />

        {/* Consumer */}
        <Route path="/marketplace" element={<ProtectedRoute roles={['consumer', 'helper']}><LocationGate><AppLayout><Marketplace /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/product/:id" element={<ProtectedRoute roles={['consumer', 'helper']}><LocationGate><AppLayout><ProductDetail /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/cart" element={<ProtectedRoute roles={['consumer']}><LocationGate><AppLayout><Cart /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/checkout" element={<ProtectedRoute roles={['consumer']}><LocationGate><AppLayout><Checkout /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/my-orders" element={<ProtectedRoute roles={['consumer']}><LocationGate><AppLayout><MyOrders /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/orders/:id/track" element={<ProtectedRoute><LocationGate><AppLayout><OrderTracking /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/bulk-orders" element={<ProtectedRoute roles={['consumer']}><LocationGate><AppLayout><BulkOrders /></AppLayout></LocationGate></ProtectedRoute>} />

        {/* Farmer */}
        <Route path="/farmer" element={<ProtectedRoute roles={['farmer']}><LocationGate><AppLayout><FarmerDashboard /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/farmer/product" element={<ProtectedRoute roles={['farmer']}><LocationGate><AppLayout><AddProduct /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/farmer/orders" element={<ProtectedRoute roles={['farmer']}><LocationGate><AppLayout><FarmerOrders /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/farmer/earnings" element={<ProtectedRoute roles={['farmer']}><LocationGate><AppLayout><FarmerEarnings /></AppLayout></LocationGate></ProtectedRoute>} />

        {/* Driver */}
        <Route path="/driver" element={<ProtectedRoute roles={['driver']}><LocationGate><AppLayout><DriverDashboard /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/driver/available" element={<ProtectedRoute roles={['driver']}><LocationGate><AppLayout><AvailablePickups /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/driver/history" element={<ProtectedRoute roles={['driver']}><LocationGate><AppLayout><DriverHistory /></AppLayout></LocationGate></ProtectedRoute>} />

        {/* Admin */}
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AppLayout><AdminDashboard /></AppLayout></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AppLayout><ManageUsers /></AppLayout></ProtectedRoute>} />
        <Route path="/admin/orders" element={<ProtectedRoute roles={['admin']}><AppLayout><ManageOrders /></AppLayout></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute roles={['admin']}><AppLayout><AdminSettings /></AppLayout></ProtectedRoute>} />

        {/* Helper */}
        <Route path="/helper" element={<ProtectedRoute roles={['helper']}><LocationGate><AppLayout><HelperDashboard /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/helper/farmers" element={<ProtectedRoute roles={['helper']}><LocationGate><AppLayout><MyFarmers /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/helper/add-product" element={<ProtectedRoute roles={['helper']}><LocationGate><AppLayout><HelperAddProduct /></AppLayout></LocationGate></ProtectedRoute>} />
        <Route path="/helper/register-farmer" element={<ProtectedRoute roles={['helper']}><LocationGate><AppLayout><HelperRegisterFarmer /></AppLayout></LocationGate></ProtectedRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <SocketProvider>
          <CartProvider>
            <AppRoutes />
            <Toaster
              position="top-right"
              toastOptions={{
                style: { background: '#1e293b', color: '#fff', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12 },
                success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
                error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
              }}
            />
          </CartProvider>
        </SocketProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
