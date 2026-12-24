import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { env } from '../config/env';

let accessTokenMemory: string | null = null;
let csrfTokenMemory: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

const CSRF_STORAGE_KEY = 'sw_csrf_token';

export function setAuthTokens(accessToken: string | null, csrfToken?: string | null) {
  accessTokenMemory = accessToken;
  if (csrfToken !== undefined) {
    csrfTokenMemory = csrfToken;
    try {
      if (csrfToken) {
        localStorage.setItem(CSRF_STORAGE_KEY, csrfToken);
      } else {
        localStorage.removeItem(CSRF_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  }
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function registerUnauthorizedHandler(cb: () => void) {
  onUnauthorizedCallback = cb;
}

function readCookie(name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function getCsrfToken(): string | null {
  try {
    return readCookie('sw_csrf') || csrfTokenMemory || localStorage.getItem(CSRF_STORAGE_KEY);
  } catch {
    return readCookie('sw_csrf') || csrfTokenMemory;
  }
}

export const api = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessTokenMemory) {
    config.headers.Authorization = `Bearer ${accessTokenMemory}`;
  }
  const csrf = getCsrfToken();
  if (csrf) {
    config.headers['X-CSRF-Token'] = csrf;
  }
  return config;
});

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  pendingQueue.forEach((p) => {
    if (error || !token) p.reject(error);
    else p.resolve(token);
  });
  pendingQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const isAuthRefreshOrLogin =
      originalRequest?.url?.includes('/auth/refresh') ||
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/register');

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthRefreshOrLogin) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const csrf = getCsrfToken();
        const res = await axios.post(
          `${env.apiUrl}/auth/refresh`,
          {},
          {
            withCredentials: true,
            headers: csrf ? { 'X-CSRF-Token': csrf } : undefined,
          }
        );
        const newToken = res.data?.data?.accessToken as string;
        const newCsrf = res.data?.data?.csrfToken as string | undefined;
        setAuthTokens(newToken, newCsrf ?? csrfTokenMemory);
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        setAuthTokens(null, null);
        processQueue(refreshError, null);
        if (onUnauthorizedCallback) {
          onUnauthorizedCallback();
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(err)) {
    if (!err.response && err.code === 'ERR_NETWORK') {
      return 'Cannot reach SpendWise backend API. Ensure the backend server is running.';
    }
    const data = err.response?.data as {
      error?: { message?: string; details?: Record<string, string[]> };
      message?: string;
    };
    if (data?.error?.details) {
      const firstField = Object.values(data.error.details).find((arr) => arr && arr.length > 0);
      if (firstField?.[0]) return firstField[0];
    }
    return data?.error?.message || data?.message || err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
