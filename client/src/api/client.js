import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach token and gemini api key
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('applywise_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const geminiKey = localStorage.getItem('applywise_gemini_key');
    if (geminiKey) {
      config.headers['x-gemini-api-key'] = geminiKey;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle authentication expiration on protected routes only
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register');

    if (error.response && error.response.status === 401 && !isAuthRoute) {
      // Clear token only if on a protected route where token was invalid/expired
      if (localStorage.getItem('applywise_token')) {
        localStorage.removeItem('applywise_token');
        localStorage.removeItem('applywise_user');
        window.location.href = '/login?expired=1';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
