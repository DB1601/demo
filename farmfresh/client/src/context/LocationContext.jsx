import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { authAPI } from '../services/api';

const LocationContext = createContext(null);
export const useLocation = () => useContext(LocationContext);

export const LocationProvider = ({ children }) => {
  const [location, setLocation] = useState(null); // { lat, lng, accuracy }
  const [permissionStatus, setPermissionStatus] = useState('pending'); // 'pending' | 'granted' | 'denied' | 'error'
  const [error, setError] = useState(null);
  const watchIdRef = useRef(null);
  const lastUpdateRef = useRef(0);

  const startTracking = () => {
    if (!navigator.geolocation) {
      setPermissionStatus('error');
      setError('Geolocation not supported by your browser');
      return;
    }

    const options = { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 };

    // Get initial position
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
        setLocation(loc);
        setPermissionStatus('granted');
        setError(null);
        // Push to server
        authAPI.updateLocation({ lat: loc.lat, lng: loc.lng }).catch(() => {});
      },
      (err) => {
        setPermissionStatus(err.code === 1 ? 'denied' : 'error');
        setError(err.message);
      },
      options
    );

    // Continuous tracking
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        // Throttle updates to every 10 seconds
        if (now - lastUpdateRef.current < 10000) return;
        lastUpdateRef.current = now;
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
        setLocation(loc);
        authAPI.updateLocation({ lat: loc.lat, lng: loc.lng }).catch(() => {});
      },
      () => {},
      options
    );
  };

  const requestPermission = () => {
    setPermissionStatus('pending');
    startTracking();
  };

  useEffect(() => {
    startTracking();
    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  return (
    <LocationContext.Provider value={{ location, permissionStatus, error, requestPermission }}>
      {children}
    </LocationContext.Provider>
  );
};
