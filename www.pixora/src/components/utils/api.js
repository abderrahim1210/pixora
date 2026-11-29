import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

let activeGlobalRequests = 0;
const globalLoadingListeners = new Set();

export const subscribeToGlobalLoading = (listener) => {
  globalLoadingListeners.add(listener);
  return () => globalLoadingListeners.delete(listener);
};

export const getGlobalLoadingCount = () => activeGlobalRequests;

const notifyGlobalLoadingListeners = () => {
  globalLoadingListeners.forEach((listener) => listener());
};

const startGlobalLoading = (config) => {
  if (config.skipGlobalLoading || config.globalLoadingTracked) return;
  config.globalLoadingTracked = true;
  activeGlobalRequests += 1;
  notifyGlobalLoadingListeners();
};

const stopGlobalLoading = (config) => {
  if (!config?.globalLoadingTracked) return;
  config.globalLoadingTracked = false;
  activeGlobalRequests = Math.max(0, activeGlobalRequests - 1);
  notifyGlobalLoadingListeners();
};

export const resetCsrfToken = () => {};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  startGlobalLoading(config);
  return config;
});

api.interceptors.response.use(
  (response) => {
    stopGlobalLoading(response.config);
    return response;
  },
  (error) => {
    stopGlobalLoading(error.config);
    return Promise.reject(error);
  }
);

export const apiUrl = (path) => `/backend/${path.replace(/^\/+/, '')}`;