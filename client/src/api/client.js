import axios from 'axios';

const API_REQUEST_TIMEOUT_MS = 150_000;

const isLocalHost =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

const DEFAULT_API_BASE_URL = isLocalHost
  ? '/api'
  : 'https://applywise-ai-internship-copilot.onrender.com/api';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || DEFAULT_API_BASE_URL,
  timeout: API_REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getApiErrorMessage = (error, fallback) => {
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return `This request timed out after ${API_REQUEST_TIMEOUT_MS / 1000} seconds. Please try again.`;
  }
  return error?.response?.data?.message || fallback;
};

// Request interceptor to attach the authenticated user's token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('applywise_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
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
