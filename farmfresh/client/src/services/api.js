const API_BASE = '/api';

const getHeaders = () => {
  const token = localStorage.getItem('ff_token');
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
};

const handleResponse = async (res) => {
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
};

export const authAPI = {
  register: (data) => fetch(`${API_BASE}/auth/register`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  login: (data) => fetch(`${API_BASE}/auth/login`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  sendOtp: (phone) => fetch(`${API_BASE}/auth/send-otp`, { method: 'POST', headers: getHeaders(), body: JSON.stringify({ phone }) }).then(handleResponse),
  verifyOtp: (data) => fetch(`${API_BASE}/auth/verify-otp`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  firebaseLogin: (data) => fetch(`${API_BASE}/auth/firebase-login`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  getMe: () => fetch(`${API_BASE}/auth/me`, { headers: getHeaders() }).then(handleResponse),
  updateLocation: (data) => fetch(`${API_BASE}/auth/update-location`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  updateProfile: (data) => fetch(`${API_BASE}/auth/profile`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  onboardFarmer: (data) => fetch(`${API_BASE}/auth/onboard-farmer`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
};

export const productAPI = {
  getAll: (params = '') => fetch(`${API_BASE}/product?${params}`, { headers: getHeaders() }).then(handleResponse),
  getById: (id) => fetch(`${API_BASE}/product/${id}`, { headers: getHeaders() }).then(handleResponse),
  getMyProduct: (farmerId = '') => fetch(`${API_BASE}/product/farmer/my${farmerId ? `?farmerId=${farmerId}` : ''}`, { headers: getHeaders() }).then(handleResponse),
  getStats: () => fetch(`${API_BASE}/product/farmer/stats`, { headers: getHeaders() }).then(handleResponse),
  create: (data) => fetch(`${API_BASE}/product`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  update: (id, data) => fetch(`${API_BASE}/product/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  delete: (id) => fetch(`${API_BASE}/product/${id}`, { method: 'DELETE', headers: getHeaders() }).then(handleResponse),
};

export const orderAPI = {
  calculateFee: (data) => fetch(`${API_BASE}/orders/calculate-fee`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  create: (data) => fetch(`${API_BASE}/orders`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  getMyOrders: () => fetch(`${API_BASE}/orders/my`, { headers: getHeaders() }).then(handleResponse),
  getById: (id) => fetch(`${API_BASE}/orders/${id}`, { headers: getHeaders() }).then(handleResponse),
  updateStatus: (id, data) => fetch(`${API_BASE}/orders/${id}/status`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  getAvailableForDrivers: () => fetch(`${API_BASE}/orders/available/drivers`, { headers: getHeaders() }).then(handleResponse),
  acceptDelivery: (id) => fetch(`${API_BASE}/orders/${id}/accept-delivery`, { method: 'PUT', headers: getHeaders() }).then(handleResponse),
  rate: (id, data) => fetch(`${API_BASE}/orders/${id}/rate`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  createPaymentIntent: (data) => fetch(`${API_BASE}/orders/create-payment-intent`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
};

export const bulkOrderAPI = {
  getAll: () => fetch(`${API_BASE}/bulk-orders`, { headers: getHeaders() }).then(handleResponse),
  getMy: () => fetch(`${API_BASE}/bulk-orders/my`, { headers: getHeaders() }).then(handleResponse),
  getById: (id) => fetch(`${API_BASE}/bulk-orders/${id}`, { headers: getHeaders() }).then(handleResponse),
  create: (data) => fetch(`${API_BASE}/bulk-orders`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  join: (id, data) => fetch(`${API_BASE}/bulk-orders/${id}/join`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  pay: (id, data) => fetch(`${API_BASE}/bulk-orders/${id}/pay`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  seed: () => fetch(`${API_BASE}/bulk-orders/seed`, { method: 'POST', headers: getHeaders(), body: '{}' }).then(handleResponse),
};

export const adminAPI = {
  getStats: (timeframe = 'year') => fetch(`${API_BASE}/admin/stats?timeframe=${timeframe}`, { headers: getHeaders() }).then(handleResponse),
  getUsers: (role = '') => fetch(`${API_BASE}/admin/users?role=${role}`, { headers: getHeaders() }).then(handleResponse),
  toggleUserActive: (id) => fetch(`${API_BASE}/admin/users/${id}/toggle-active`, { method: 'PUT', headers: getHeaders() }).then(handleResponse),
  deleteUser: (id) => fetch(`${API_BASE}/admin/users/${id}`, { method: 'DELETE', headers: getHeaders() }).then(handleResponse),
  getOrders: () => fetch(`${API_BASE}/admin/orders`, { headers: getHeaders() }).then(handleResponse),
  getSettings: () => fetch(`${API_BASE}/admin/settings`, { headers: getHeaders() }).then(handleResponse),
  updateSettings: (data) => fetch(`${API_BASE}/admin/settings`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  approveHelper: (id) => fetch(`${API_BASE}/admin/helpers/${id}/approve`, { method: 'PUT', headers: getHeaders() }).then(handleResponse),
  verifyFarmer: (id) => fetch(`${API_BASE}/admin/farmers/${id}/verify`, { method: 'PUT', headers: getHeaders() }).then(handleResponse),
};

export const notificationAPI = {
  getAll: () => fetch(`${API_BASE}/notifications`, { headers: getHeaders() }).then(handleResponse),
  markRead: (id) => fetch(`${API_BASE}/notifications/${id}/read`, { method: 'PUT', headers: getHeaders() }).then(handleResponse),
  markAllRead: () => fetch(`${API_BASE}/notifications/read-all/action`, { method: 'PUT', headers: getHeaders() }).then(handleResponse),
  delete: (id) => fetch(`${API_BASE}/notifications/${id}`, { method: 'DELETE', headers: getHeaders() }).then(handleResponse),
};

export const uploadAPI = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const token = localStorage.getItem('ff_token');
    return fetch(`${API_BASE}/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }).then(handleResponse);
  },
};

export const chatAPI = {
  send: (message, history) => fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ message, history }),
  }).then(handleResponse),
};
