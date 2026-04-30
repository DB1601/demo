import { useLocation } from '../context/LocationContext';
import { MapPin, Navigation, RefreshCw, Shield } from 'lucide-react';

export default function LocationGate({ children }) {
  const { permissionStatus, error, requestPermission } = useLocation();

  if (permissionStatus === 'granted') return children;

  if (permissionStatus === 'pending') {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center p-6">
        <div className="text-center animate-fade-in">
          <div className="w-20 h-20 bg-primary-500/10 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
            <Navigation className="w-10 h-10 text-primary-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Detecting Your Location</h2>
          <p className="text-surface-400">Please allow location access when prompted...</p>
          <div className="mt-6 flex justify-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary-500 animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 rounded-full bg-primary-500 animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 rounded-full bg-primary-500 animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    );
  }

  if (permissionStatus === 'denied') {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center p-6">
        <div className="glass-card p-10 max-w-md w-full text-center animate-fade-in">
          {/* Animated icon */}
          <div className="relative w-24 h-24 mx-auto mb-8">
            <div className="w-24 h-24 bg-red-500/10 rounded-full flex items-center justify-center border-2 border-red-500/30">
              <MapPin className="w-10 h-10 text-red-400" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center border border-red-500/30">
              <span className="text-red-400 text-lg">!</span>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-white mb-3">Location Access Required</h2>
          <p className="text-surface-400 mb-6 leading-relaxed">
            FarmFresh Direct connects you with farmers <strong className="text-white">within 5 km</strong> of your location. 
            Location access is required to show nearby product and enable deliveries.
          </p>

          <div className="bg-surface-800/60 rounded-xl p-4 mb-6 text-left space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Shield className="w-4 h-4 text-primary-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">How to enable location</p>
                <p className="text-xs text-surface-400 mt-1">
                  Click the lock/info icon in your browser's address bar → Site settings → Location → Allow
                </p>
              </div>
            </div>
          </div>

          <button onClick={requestPermission} className="btn-primary w-full py-3 text-base">
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
          <p className="text-xs text-surface-500 mt-4">
            Your location data is used only for finding nearby farmers and is never shared.
          </p>
        </div>
      </div>
    );
  }

  // Error state — allow retry but don't block
  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center p-6">
      <div className="glass-card p-10 max-w-md w-full text-center animate-fade-in">
        <div className="w-20 h-20 bg-yellow-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border-2 border-yellow-500/30">
          <Navigation className="w-10 h-10 text-yellow-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-3">Location Unavailable</h2>
        <p className="text-surface-400 mb-2">{error || 'Could not get your location'}</p>
        <p className="text-sm text-surface-500 mb-6">Please ensure GPS is enabled on your device.</p>
        <button onClick={requestPermission} className="btn-primary w-full py-3">
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      </div>
    </div>
  );
}
