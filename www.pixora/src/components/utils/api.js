import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.defaults.xsrfCookieName = 'XSRF-TOKEN';
api.defaults.xsrfHeaderName = 'X-XSRF-TOKEN';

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

let csrfCookieRequest;
const stateChangingMethods = new Set(['post', 'put', 'patch', 'delete']);

// Call this after logout to force a fresh CSRF token on the next mutating request
export const resetCsrfToken = () => {
  csrfCookieRequest = undefined;
};

api.interceptors.request.use(async (config) => {
  if (stateChangingMethods.has(config.method?.toLowerCase() ?? 'get')) {
    if (!csrfCookieRequest) {
      csrfCookieRequest = api.get('/sanctum/csrf-cookie', { skipGlobalLoading: true }).catch((error) => {
        csrfCookieRequest = undefined;
        throw error;
      });
    }

    await csrfCookieRequest;
  }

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

// NOTE: This SPA uses Sanctum cookie-based auth (session + XSRF token).
// Do NOT attach a Bearer token — that is for token-based API clients, not SPAs.
// The 'Authorization' header would cause Sanctum to treat the request as a
// token request and bypass the stateful session guard entirely.

export const apiUrl = (path) =>
  `/backend/${path.replace(/^\/+/, '')}`;
