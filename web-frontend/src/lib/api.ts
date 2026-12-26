const PRODUCTION_API_URL = 'https://seedha-backend-hpol.onrender.com/api/v1';

export function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envUrl && envUrl.trim() !== '') {
    return envUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.hostname === 'localhost') {
    return 'http://localhost:4000/api/v1';
  }
  return PRODUCTION_API_URL;
}

const AUTH_TOKEN_KEY = 'seedha_auth_token';
const REFRESH_TOKEN_KEY = 'seedha_refresh_token';

let currentAuthToken: string | null = null;
let currentRefreshToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let onAuthFailureCallback: (() => void) | null = null;

if (typeof window !== 'undefined') {
  try {
    currentAuthToken = window.localStorage.getItem(AUTH_TOKEN_KEY);
    currentRefreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {}
}

export function setOnAuthFailure(cb: (() => void) | null) {
  onAuthFailureCallback = cb;
}

export function setAuthToken(token: string | null) {
  currentAuthToken = token;
  if (typeof window !== 'undefined') {
    try {
      if (token) window.localStorage.setItem(AUTH_TOKEN_KEY, token);
      else window.localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {}
  }
}

export function getAuthToken(): string | null {
  if (!currentAuthToken && typeof window !== 'undefined') {
    try {
      currentAuthToken = window.localStorage.getItem(AUTH_TOKEN_KEY);
    } catch {}
  }
  return currentAuthToken;
}

export function setRefreshToken(token: string | null) {
  currentRefreshToken = token;
  if (typeof window !== 'undefined') {
    try {
      if (token) window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
      else window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {}
  }
}

export function getRefreshToken(): string | null {
  if (!currentRefreshToken && typeof window !== 'undefined') {
    try {
      currentRefreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {}
  }
  return currentRefreshToken;
}

export function clearTokens() {
  setAuthToken(null);
  setRefreshToken(null);
}

async function tryRefreshAccessToken(): Promise<string | null> {
  const rt = getRefreshToken();
  if (!rt) return null;
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      });
      if (!res.ok) {
        clearTokens();
        onAuthFailureCallback?.();
        return null;
      }
      const data = await res.json();
      const newAccess = data?.accessToken || data?.access_token || data?.token;
      const newRefresh = data?.refreshToken || data?.refresh_token;
      if (newAccess) setAuthToken(newAccess);
      if (newRefresh) setRefreshToken(newRefresh);
      return newAccess || null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function request<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const { skipAuth, ...fetchOpts } = options;
  const headers = new Headers(fetchOpts.headers || {});
  if (!headers.has('Content-Type') && !(fetchOpts.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getAuthToken();
  if (!skipAuth && token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  let res = await fetch(url, { ...fetchOpts, headers });

  if (res.status === 401 && !skipAuth && getRefreshToken()) {
    const newToken = await tryRefreshAccessToken();
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      res = await fetch(url, { ...fetchOpts, headers });
    }
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.message) {
        message = Array.isArray(errBody.message) ? errBody.message.join(', ') : String(errBody.message);
      }
    } catch {}
    throw new Error(message);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface ApiUser {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  avatarUrl?: string;
}

export const api = {
  auth: {
    login: (payload: { identifier?: string; email?: string; phone?: string; password: string }) =>
      request<{ accessToken?: string; refreshToken?: string; user: ApiUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuth: true,
      }),
    register: (payload: { name: string; email?: string; phone?: string; password: string }) =>
      request<{ accessToken?: string; refreshToken?: string; user: ApiUser }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuth: true,
      }),
    sendOtp: (payload: { phone?: string; email?: string }) =>
      request<{ success: boolean; message?: string }>('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuth: true,
      }),
    verifyOtp: (payload: { phone?: string; email?: string; otp: string; name?: string }) =>
      request<{ accessToken?: string; refreshToken?: string; user: ApiUser }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuth: true,
      }),
    me: () => request<ApiUser>('/auth/me'),
    updateProfile: (payload: Partial<ApiUser>) =>
      request<ApiUser>('/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
    logout: () => request<{ success: boolean }>('/auth/logout', { method: 'POST' }).catch(() => ({ success: true })),
  },

  properties: {
    getAll: (params?: Record<string, string | number | boolean | undefined>) => {
      const qs = new URLSearchParams();
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
        });
      }
      const query = qs.toString();
      return request<any>(`/properties${query ? `?${query}` : ''}`);
    },
    getById: (id: string) => request<any>(`/properties/${id}`),
    create: (payload: any) => request<any>('/properties', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id: string, payload: any) =>
      request<any>(`/properties/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    delete: (id: string) => request<any>(`/properties/${id}`, { method: 'DELETE' }),
    getMy: () => request<any[]>('/properties/my'),
    getSaved: () => request<any[]>('/properties/my/saved'),
    toggleSave: (id: string) => request<{ saved: boolean }>(`/properties/${id}/save`, { method: 'POST' }),
    uploadImage: async (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return request<{ url: string }>('/properties/upload-image', { method: 'POST', body: fd });
    },
  },

  visits: {
    create: (propertyId: string, payload: any) =>
      request<any>(`/properties/${propertyId}/visits`, { method: 'POST', body: JSON.stringify(payload) }),
    getMy: () => request<any[]>('/visits/my'),
  },

  homeLoans: {
    getOffers: () => request<any[]>('/home-loans/offers'),
    create: (payload: any) => request<any>('/home-loans', { method: 'POST', body: JSON.stringify(payload) }),
    getMy: () => request<any[]>('/home-loans/my'),
  },

  rentalAgreements: {
    preview: (details: any) => request<any>('/rental-agreements/preview', { method: 'POST', body: JSON.stringify(details), skipAuth: true }),
    order: (payload: { details: any; payment: any }) =>
      request<any>('/rental-agreements/order', { method: 'POST', body: JSON.stringify(payload) }),
    create: (payload: any) => request<any>('/rental-agreements/order', { method: 'POST', body: JSON.stringify(payload) }),
    getMy: () => request<any[]>('/rental-agreements/my'),
    getById: (id: string) => request<any>(`/rental-agreements/${id}`),
  },

  propertyManagement: {
    checkTenantVisitingAccess: () => request<{ paid: boolean; fee: number }>('/property-management/tenant-visiting-access'),
    create: (payload: any) => request<any>('/property-management/requests', { method: 'POST', body: JSON.stringify(payload) }),
    getMy: () => request<any[]>('/property-management/my'),
    getById: (id: string) => request<any>(`/property-management/${id}`),
  },

  ownerBackground: {
    checkAccess: () => request<{ paid: boolean; fee: number }>('/owner-background/access'),
    create: (payload: any) => request<any>('/owner-background', { method: 'POST', body: JSON.stringify(payload) }),
    getMy: () => request<any[]>('/owner-background/my'),
  },

  subscriptions: {
    getStatus: () => request<{ active: boolean; subscription: any }>('/subscriptions/status'),
    activate: (payload: any) =>
      request<{ active: boolean; subscription: any }>('/subscriptions/activate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  payments: {
    createOrder: (payload: { amount: number; purpose: string; propertyId?: string }) =>
      request<any>('/payments/order', { method: 'POST', body: JSON.stringify(payload) }),
    verify: (payload: any) => request<any>('/payments/verify', { method: 'POST', body: JSON.stringify(payload) }),
    cancel: (payload: any) => request<any>('/payments/cancel', { method: 'POST', body: JSON.stringify(payload) }),
    getMy: () => request<any[]>('/payments/my'),
  },

  documents: {
    getMy: () => request<any[]>('/documents/my'),
    create: (payload: any) => request<any>('/documents', { method: 'POST', body: JSON.stringify(payload) }),
    delete: (id: string) => request<any>(`/documents/${id}`, { method: 'DELETE' }),
  },

  chat: {
    getConversations: () => request<any[]>('/chat/conversations'),
    getConversation: (propertyId: string) => request<any>(`/chat/conversation/${propertyId}`),
    getStatus: (propertyId: string) => request<any>(`/chat/status/${propertyId}`),
    sendMessage: (payload: { propertyId: string; message: string; senderRole?: string; userId?: string }) =>
      request<any>('/chat/message', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    unlock: (payload: { propertyId: string; userId?: string }) =>
      request<any>('/chat/unlock', { method: 'POST', body: JSON.stringify(payload) }),
  },

  notifications: {
    getFeed: (userId?: string) =>
      request<any[]>(`/notifications/feed${userId ? `?userId=${encodeURIComponent(userId)}` : ''}`),
    markRead: (id: string, userId?: string) =>
      request<any>('/notifications/read', {
        method: 'POST',
        body: JSON.stringify({ id, userId }),
      }),
  },
};
