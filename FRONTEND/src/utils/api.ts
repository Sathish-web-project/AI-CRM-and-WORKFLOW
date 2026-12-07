import axios from 'axios';

export const API_BASE_URL = String(
  (import.meta as any).env?.VITE_API_URL || 'http://localhost:5001/api/v1'
).replace(/\/+$/, '');

export const SERVER_ORIGIN = API_BASE_URL.replace(/\/api\/v1$/, '');

export const PUBLIC_SITE_URL = String(
  (import.meta as any).env?.VITE_PUBLIC_SITE_URL || 'http://localhost:5174'
).replace(/\/+$/, '');

export function resolveBackendAssetUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  return `${SERVER_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function getStoredToken(key: string): string | null {
  return localStorage.getItem(key) || sessionStorage.getItem(key);
}

export function clearAuthStorage() {
  for (const key of ['accessToken', 'refreshToken', 'user', 'nexus_user_profile']) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let refreshingPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const refreshToken = getStoredToken('refreshToken');
  try {
    const res = await axios.post(
      `${API_BASE_URL}/auth/refresh-token`,
      refreshToken ? { refreshToken } : {},
      { withCredentials: true }
    );
    const newAccessToken = res.data?.data?.accessToken || null;
    if (newAccessToken) {
      if (sessionStorage.getItem('accessToken')) {
        sessionStorage.setItem('accessToken', newAccessToken);
      } else {
        localStorage.setItem('accessToken', newAccessToken);
      }
      return newAccessToken;
    }
  } catch {
    return null;
  }
  return null;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const reqUrl = String(originalRequest?.url || '');
    const isAuthEndpoint =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/register') ||
      reqUrl.includes('/auth/refresh-token');

    if (error?.response?.status === 401 && !isAuthEndpoint && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      if (!refreshingPromise) {
        refreshingPromise = tryRefreshAccessToken().finally(() => {
          refreshingPromise = null;
        });
      }
      const newToken = await refreshingPromise;
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      }

      clearAuthStorage();
      window.dispatchEvent(new Event('auth:logout'));
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
