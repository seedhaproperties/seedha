import { Platform } from 'react-native';
import Constants from 'expo-constants';

export const getHost = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return window.location.hostname;
  }
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest2?.extra?.expoClient?.hostUri;
  const debuggerHost = hostUri?.split(':')[0];
  // If running via Expo Tunnel (.exp.direct), the tunnel only forwards Metro (port 8081), not port 4000.
  // We fall back to the LAN IP of the host machine so phones on Wi-Fi can reach the API.
  if (debuggerHost && !debuggerHost.includes('exp.direct')) {
    return debuggerHost;
  }
  return '192.168.31.145';
};

export const PRODUCTION_API_URL = 'https://seedha-backend-hpol.onrender.com/api/v1';

export const getApiBaseUrl = () => {
  // 1. Explicit environment variable takes top precedence
  if (process.env.EXPO_PUBLIC_API_URL && process.env.EXPO_PUBLIC_API_URL.trim() !== '') {
    const raw = process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
    if (raw.includes('localhost') || raw.includes('127.0.0.1')) {
      const host = getHost();
      return raw.replace('localhost', host).replace('127.0.0.1', host);
    }
    return raw;
  }

  // 2. Web browser on localhost: connect to local backend only if local flag is active
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocal && process.env.EXPO_PUBLIC_USE_LOCAL_BACKEND === 'true') {
      return `http://${window.location.hostname}:4000/api/v1`;
    }
  }

  // 3. Fallback to production Render backend
  return PRODUCTION_API_URL;
};

let currentAuthToken: string | null = null;
let currentRefreshToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let onAuthFailureCallback: (() => void) | null = null;

if (typeof window !== 'undefined' && window.localStorage) {
  try {
    currentAuthToken = window.localStorage.getItem('seedha_auth_token');
    currentRefreshToken = window.localStorage.getItem('seedha_refresh_token');
  } catch { }
}

export function setOnAuthFailure(cb: (() => void) | null) {
  onAuthFailureCallback = cb;
}

export function setRefreshToken(token: string | null) {
  currentRefreshToken = token;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      if (token) {
        window.localStorage.setItem('seedha_refresh_token', token);
      } else {
        window.localStorage.removeItem('seedha_refresh_token');
      }
    } catch { }
  }
}

export function getRefreshToken(): string | null {
  return currentRefreshToken;
}

async function refreshAccessToken(): Promise<string | null> {
  if (!currentRefreshToken) return null;
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'bypass-tunnel-reminder': 'true',
          'ngrok-skip-browser-warning': 'true',
        },
        body: JSON.stringify({ refreshToken: currentRefreshToken }),
      });
      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
        if (data?.refreshToken) {
          setRefreshToken(data.refreshToken);
        }
        return data.accessToken as string;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export function setAuthToken(token: string | null) {
  currentAuthToken = token;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      if (token) {
        window.localStorage.setItem('seedha_auth_token', token);
      } else {
        window.localStorage.removeItem('seedha_auth_token');
      }
    } catch { }
  }
}

export function getAuthToken(): string | null {
  return currentAuthToken;
}

// ── In-Memory & Persistent Stale-While-Revalidate Cache ──
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const memoryCache = new Map<string, CacheEntry<any>>();
const inFlightRequests = new Map<string, Promise<any>>();

export function getCachedData<T>(key: string, maxAgeMs = 300000): T | null {
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.timestamp < maxAgeMs) {
    return mem.data as T;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(`seedha_cache_${key}`);
      if (raw) {
        const item: CacheEntry<T> = JSON.parse(raw);
        if (item && Date.now() - item.timestamp < maxAgeMs) {
          memoryCache.set(key, item);
          return item.data;
        }
      }
    } catch {}
  }
  return null;
}

export function setCachedData<T>(key: string, data: T): void {
  const entry: CacheEntry<T> = { data, timestamp: Date.now() };
  memoryCache.set(key, entry);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(`seedha_cache_${key}`, JSON.stringify(entry));
    } catch {}
  }
}

// ── Early Background Render Wake-Up Signal ──
export function wakeUpBackend(): void {
  try {
    // Ping root URL (/) which returns 200 OK across all backend versions and wakes up sleeping Render container
    const rootUrl = getApiBaseUrl().replace(/\/api\/v1\/?$/, '') || 'https://seedha-backend-hpol.onrender.com';
    fetch(rootUrl, { method: 'GET' }).catch(() => {});
  } catch {}
}

if (typeof window !== 'undefined' || Platform.OS !== 'web') {
  setTimeout(wakeUpBackend, 100);
}

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  skipCache?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isGet = method === 'GET';
  const url = `${getApiBaseUrl()}${path}`;
  const cacheKey = `${method}:${path}`;

  // Request deduplication for parallel identical GET requests
  if (isGet && inFlightRequests.has(cacheKey) && !options.skipCache) {
    return inFlightRequests.get(cacheKey) as Promise<T>;
  }

  // Fast adaptive timeouts: 8s for session/health check to prevent blocking app startup; 20s for general calls
  const defaultTimeout = path.includes('/auth/me') || path.includes('/health') ? 8000 : 20000;
  const timeoutMs = options.timeoutMs ?? defaultTimeout;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'bypass-tunnel-reminder': 'true',
    'ngrok-skip-browser-warning': 'true',
    ...(currentAuthToken ? { Authorization: `Bearer ${currentAuthToken}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const fetchPromise = (async () => {
    try {
      const res = await fetch(url, { ...options, headers, signal: controller.signal });
      clearTimeout(timeoutId);
      const text = await res.text();
      let data: any = {};
      if (text && text.trim()) {
        try {
          data = JSON.parse(text);
        } catch {
          data = { message: text };
        }
      }
      if (!res.ok) {
        const isAuthEndpoint =
          path === '/auth/refresh' || path === '/auth/login' || path === '/auth/register';
        if (res.status === 401 && !(options as any)._isRetry && !isAuthEndpoint && currentRefreshToken) {
          const newToken = await refreshAccessToken();
          if (newToken) {
            return request<T>(path, { ...options, _isRetry: true } as any);
          }
          setAuthToken(null);
          setRefreshToken(null);
          onAuthFailureCallback?.();
        }
        throw new Error(data.message || `Request failed with status ${res.status}`);
      }

      // Automatically store in cache for GET requests
      if (isGet && !options.skipCache) {
        setCachedData(cacheKey, data);
      }
      return data as T;
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        throw new Error('Connection timed out. Please check your network and make sure the server is reachable.');
      }
      // Suppress console spam for expected 401 checks (e.g. /auth/me for unauthenticated visitors)
      if (path !== '/auth/me') {
        console.warn(`[API] fetch to ${url} failed:`, err.message);
      }
      throw err;
    } finally {
      if (isGet) {
        inFlightRequests.delete(cacheKey);
      }
    }
  })();

  if (isGet) {
    inFlightRequests.set(cacheKey, fetchPromise);
  }

  return fetchPromise;
}

export const api = {
  // ── Authentication ──
  auth: {
    login: async (identifier: string, password: string) => {
      const data = await request<any>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
      }
      if (data?.refreshToken) {
        setRefreshToken(data.refreshToken);
      }
      return data;
    },
    register: async (payload: any) => {
      const data = await request<any>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
      }
      if (data?.refreshToken) {
        setRefreshToken(data.refreshToken);
      }
      return data;
    },
    sendOtp: (identifier: string) =>
      request<any>('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      }),
    resendOtp: (identifier: string) =>
      request<any>('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      }),
    verifyOtp: async (identifier: string, otp: string, name?: string) => {
      const data = await request<any>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier, otp, ...(name ? { name } : {}) }),
      });
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
      }
      return data;
    },
    completeSignup: async (payload: { name: string; phone?: string; email?: string }) => {
      const data = await request<any>('/auth/complete-signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
      }
      return data;
    },
    googleLogin: async (payload: {
      code?: string;
      codeVerifier?: string;
      redirectUri?: string;
      idToken?: string;
      accessToken?: string;
      email?: string;
      name?: string;
      googleId?: string;
      phone?: string;
    }) => {
      const data = await request<any>('/auth/google', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
      }
      return data;
    },
    appleLogin: async (payload: { email: string; name: string; appleId?: string; phone?: string }) => {
      const data = await request<any>('/auth/apple', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
      }
      return data;
    },
    refreshToken: async (refreshToken: string) => {
      const data = await request<any>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
      }
      return data;
    },
    forgotPassword: (email: string) =>
      request<any>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    me: async () => {
      const token = getAuthToken();
      if (!token || token === 'null' || token === 'undefined') {
        return null;
      }
      try {
        const res = await request<any>('/auth/me');
        if (!res || res.authenticated === false) {
          setAuthToken(null);
          return null;
        }
        return res;
      } catch (err: any) {
        if (
          err?.message?.includes('401') ||
          err?.message?.includes('Unauthorized') ||
          err?.message?.includes('expired')
        ) {
          setAuthToken(null);
          return null;
        }
        return null;
      }
    },
    updateProfile: (payload: any) =>
      request<any>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    uploadAvatar: (payload: { avatarUrl?: string; imageBase64?: string }) =>
      request<any>('/auth/upload-avatar', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    deleteAvatar: () =>
      request<any>('/auth/avatar', {
        method: 'DELETE',
      }),
    logout: () => {
      setAuthToken(null);
      setRefreshToken(null);
    },
    setToken: setAuthToken,
    getToken: getAuthToken,
  },

  // ── Properties (Buy, Rent, Commercial, Flatmates, PG) ──
  properties: {
    list: (params?: {
      type?: string;
      category?: string;
      location?: string;
      city?: string;
      minPrice?: number;
      maxPrice?: number;
      bhk?: number;
      radiusKm?: number;
      pincode?: string;
      userLat?: number;
      userLng?: number;
    }) => {
      const searchParams = new URLSearchParams();
      const listingType = params?.type || params?.category;
      if (listingType) searchParams.append('type', listingType.toUpperCase());
      if (params?.location) searchParams.append('location', params.location);
      if (params?.city) searchParams.append('city', params.city);
      if (params?.bhk) searchParams.append('bhk', String(params.bhk));
      if (params?.minPrice) searchParams.append('minPrice', String(params.minPrice));
      if (params?.maxPrice) searchParams.append('maxPrice', String(params.maxPrice));
      if (params?.radiusKm) searchParams.append('radiusKm', String(params.radiusKm));
      if (params?.pincode) searchParams.append('pincode', params.pincode);
      if (params?.userLat) searchParams.append('userLat', String(params.userLat));
      if (params?.userLng) searchParams.append('userLng', String(params.userLng));
      const q = searchParams.toString();
      return request<any>(`/properties${q ? `?${q}` : ''}`);
    },
    getCachedList: (type?: string): any[] | null => {
      const q = type ? `?type=${type.toUpperCase()}` : '';
      const cached = getCachedData<any>(`GET:/properties${q}`, 600000);
      if (cached && (cached.properties || cached.data || Array.isArray(cached))) {
        return cached.properties || cached.data || cached;
      }
      return null;
    },
    setCachedList: (list: any[], type?: string): void => {
      const q = type ? `?type=${type.toUpperCase()}` : '';
      setCachedData(`GET:/properties${q}`, { properties: list });
    },
    getAll: (params?: any) => api.properties.list(params),
    get: (id: string) => request<any>(`/properties/${id}`),
    recordView: (id: string, viewerId?: string) =>
      request<{ id: string; views: number }>(`/properties/${id}/view`, {
        method: 'POST',
        body: JSON.stringify({ viewerId }),
      }),
    getOwner: (id: string) => request<any>(`/properties/${id}/owner`),
    getMyProperties: async (userId?: string) => {
      const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
      try {
        return await request<any>(`/properties/user/my-properties${q}`);
      } catch (err: any) {
        const msg = String(err?.message || '');
        if (msg.includes('404') || msg.includes('Cannot GET')) {
          try {
            return await request<any>(`/properties/my-properties${q}`);
          } catch {
            return await request<any>(`/properties?ownerOnly=true${userId ? `&userId=${encodeURIComponent(userId)}` : ''}`);
          }
        }
        throw err;
      }
    },
    remove: (id: string) =>
      request<any>(`/properties/${id}`, {
        method: 'DELETE',
      }),
    uploadImage: (payload: { imageBase64?: string; imageUrl?: string; folder?: string }) =>
      request<any>('/properties/upload-image', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    deleteImage: (propertyId: string, publicId: string) =>
      request<any>(`/properties/${propertyId}/images?publicId=${encodeURIComponent(publicId)}`, {
        method: 'DELETE',
        body: JSON.stringify({ publicId }),
      }),
    create: (data: any) =>
      request<any>('/properties', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    toggleSave: (id: string) =>
      request<any>(`/properties/${id}/toggle-save`, {
        method: 'POST',
      }),
    getMySaved: () => request<any[]>('/properties/my/saved'),
    getMyDrafts: () => request<any[]>('/properties/my/drafts'),
    saveDraft: (draft: any) =>
      request<any>('/properties/my/drafts', {
        method: 'POST',
        body: JSON.stringify(draft),
      }),
    deleteDraft: (draftId: string) =>
      request<any>(`/properties/my/drafts/${encodeURIComponent(draftId)}`, {
        method: 'DELETE',
      }),
    boostMyProperties: () => request<{ success: boolean; boostedCount: number }>('/properties/boost-my', { method: 'POST' }),
    getLocationSuggestions: (query: string) =>
      request<any[]>(`/properties/suggestions?query=${encodeURIComponent(query || '')}`),
  },

  // ── Payments & Transactions ──
  payments: {
    getConfig: () =>
      request<{ keyId: string; mode: string; currency: string }>('/payments/config'),
    createOrder: (payload: {
      amount: number;
      purpose: string;
      propertyId?: string;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      gatewayMethod?: string;
    }) =>
      request<any>('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    verify: (payload: {
      orderId: string;
      paymentTxnId: string;
      signature?: string;
      gateway: string;
      amount: number;
      purpose: string;
      propertyId?: string;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      gatewayMethod?: string;
      status?: 'SUCCESS' | 'FAILED' | 'CANCELLED';
      failureReason?: string;
    }) =>
      request<any>('/payments/verify', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    cancel: (payload: {
      orderId: string;
      paymentTxnId?: string;
      amount: number;
      purpose: string;
      propertyId?: string;
      customerName?: string;
      customerPhone?: string;
      failureReason?: string;
    }) =>
      request<any>('/payments/cancel', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    my: () => request<any[]>('/payments/my'),
    all: () => request<any[]>('/payments/all'),
    terms: () => request<any>('/payments/terms-and-conditions'),
  },

  // ── Chat & Webhooks ──
  chat: {
    send: (payload: {
      propertyId: string;
      userId?: string;
      propertyTitle?: string;
      text?: string;
      message?: string;
      imageUrl?: string;
      senderName?: string;
      senderType?: 'USER' | 'OWNER' | 'SYSTEM';
      senderRole?: 'CUSTOMER' | 'OWNER';
      ownerName?: string;
      ownerPhone?: string;
      isPaymentPrompt?: boolean;
      paymentAmount?: number;
      paymentStatus?: string;
      paymentTxnId?: string;
    }) =>
      request<any>('/chat/message', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          text: payload.text || payload.message,
          message: payload.message || payload.text,
          senderType:
            payload.senderType ||
            (payload.senderRole === 'CUSTOMER' ? 'USER' : payload.senderRole) ||
            'USER',
        }),
      }),
    getConversation: (propertyId: string, userId?: string) =>
      request<any>(
        `/chat/conversation/${encodeURIComponent(propertyId)}${
          userId ? `?userId=${encodeURIComponent(userId)}` : ''
        }`,
      ),
    listConversations: (userId?: string) =>
      request<any[]>(
        `/chat/conversations${userId ? `?userId=${encodeURIComponent(userId)}` : ''}`,
      ),
    getStatus: (propertyId: string, userId?: string) =>
      request<{ isUnlocked: boolean; unlockFee: number; paidTxnId?: string }>(
        `/chat/status/${encodeURIComponent(propertyId)}${
          userId ? `?userId=${encodeURIComponent(userId)}` : ''
        }`,
      ),
    unlock: (payload: {
      propertyId: string;
      userId?: string;
      paymentTxnId?: string;
      amount?: number;
      ownerName?: string;
      ownerPhone?: string;
      senderName?: string;
      propertyTitle?: string;
    }) =>
      request<{
        success: boolean;
        isUnlocked: boolean;
        unlockFee: number;
        paidTxnId?: string;
        systemMessage?: any;
      }>('/chat/unlock', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    markPaid: (payload: {
      propertyId: string;
      messageId?: string;
      paymentTxnId?: string;
      amount?: number;
      userId?: string;
    }) =>
      request<{ success: boolean; paymentStatus: string; paymentTxnId: string }>('/chat/mark-paid', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    webhook: (payload: any) =>
      request<any>('/chat/webhook', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // ── Cloudinary Image Uploads ──
  uploads: {
    uploadImage: (payload: { imageBase64?: string; imageUrl?: string; folder?: string }) =>
      request<{
        success: boolean;
        url: string;
        publicId: string;
        format?: string;
        width?: number;
        height?: number;
      }>('/properties/upload-image', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    uploadImages: (images: string[], folder?: string) =>
      request<{
        success: boolean;
        count: number;
        images: Array<{ url: string; publicId: string }>;
        urls: string[];
        publicIds: string[];
      }>('/uploads/images', {
        method: 'POST',
        body: JSON.stringify({ images, folder }),
      }),
    deleteImage: (publicId: string) =>
      request<any>('/uploads/image', {
        method: 'DELETE',
        body: JSON.stringify({ publicId }),
      }),
  },

  // ── Site Visits & Rating ──
  visits: {
    book: (propertyId: string, payload: { date: string; timeSlot: string; userName: string; userPhone: string; notes?: string }) =>
      request<any>(`/properties/${propertyId}/visits`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    submitRating: (visitId: string, rating: number, comment?: string) =>
      request<any>(`/site-visits/${visitId}/rating`, {
        method: 'POST',
        body: JSON.stringify({ rating, ratingComment: comment }),
      }),
  },

  // ── Property Management (Flow D) ──
  propertyManagement: {
    getMy: () => request<any[]>('/property-management/my'),
    checkTenantVisitingAccess: () =>
      request<{ paid: boolean; fee: number }>('/property-management/tenant-visiting-access'),
    submit: (payload: {
      ownerName: string;
      ownerPhone: string;
      flatDetails: string;
      address: string;
      city: string;
      locality: string;
      serviceRequested: string;
      photos?: string[];
    }) =>
      request<any>('/property-management/requests', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // ── Home Loans (Flow E) ──
  homeLoans: {
    getMy: () => request<any[]>('/home-loans/my'),
    getTypes: () => request<any[]>('/home-loans/types'),
    calculate: (payload: { loanAmount: number; interestRate: number; tenureYears: number; monthlyIncome?: number; existingEmi?: number }) =>
      request<any>('/home-loans/calculate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    compareBanks: (params?: { loanAmount?: number; tenureYears?: number }) => {
      const queryParts: string[] = [];
      if (params?.loanAmount) queryParts.push(`loanAmount=${params.loanAmount}`);
      if (params?.tenureYears) queryParts.push(`tenureYears=${params.tenureYears}`);
      const qs = queryParts.length ? `?${queryParts.join('&')}` : '';
      return request<any>(`/home-loans/compare-banks${qs}`);
    },
    getDocuments: (loanType: string) => request<any>(`/home-loans/documents/${loanType}`),
    requestAssistance: (payload: any) =>
      request<any>('/home-loans/assistance', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // ── Rental Agreements (Flow F) ──
  rentalAgreements: {
    getMy: () => request<any[]>('/rental-agreements/my'),
    preview: (details: any) =>
      request<any>('/rental-agreements/preview', {
        method: 'POST',
        body: JSON.stringify(details),
      }),
    order: (details: any, payment: { paymentTxnId: string; paymentAmount: number }) =>
      request<any>('/rental-agreements/order', {
        method: 'POST',
        body: JSON.stringify({ details, payment }),
      }),
    get: (id: string) => request<any>(`/rental-agreements/${id}`),
  },

  // ── Subscriptions (Seedha Property Pass) ──
  subscriptions: {
    getStatus: () => request<{ active: boolean; subscription: any }>('/subscriptions/status'),
    activate: (payload: { planId?: string; amount?: number; paymentTxnId?: string }) =>
      request<{ active: boolean; subscription: any }>('/subscriptions/activate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // ── User Documents ──
  documents: {
    getMy: () => request<any[]>('/documents/my'),
    create: (payload: { name: string; category?: string; fileName?: string; fileType?: string; fileUrl: string }) =>
      request<any>('/documents', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      request<any>(`/documents/${id}`, {
        method: 'DELETE',
      }),
  },

  // ── Owner Background Verification (Flow G & Flow B) ──
  ownerBackground: {
    getMy: () => request<any[]>('/owner-background/my'),
    checkAccess: () =>
      request<{ paid: boolean; fee: number; transaction: any }>('/owner-background/access'),
    create: (payload: { flatNumber: string; buildingName: string; propertyAddress: string; city: string; ownerName: string; ownerPhone: string }) =>
      request<any>('/owner-background', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    pay: (id: string, paymentTxnId: string, paymentAmount: number = 499) =>
      request<any>(`/owner-background/${id}/pay`, {
        method: 'POST',
        body: JSON.stringify({ paymentTxnId, paymentAmount }),
      }),
    getReport: (id: string) => request<any>(`/owner-background/${id}/report`),
  },

  // ── Admin Operations & Review Queues (Section 2) ──
  admin: {
    getOverview: () => request<any>('/admin/overview'),
    getFlatsQueue: () => request<any[]>('/admin/flats-review'),
    getRentQueue: () => request<any[]>('/admin/rent-review'),
    getCommercialQueue: () => request<any[]>('/admin/commercial-review'),
    assignPropertyFieldWork: (id: string, fieldAgentName: string, fieldNotes?: string) =>
      request<any>(`/admin/properties/${id}/assign-field-work`, {
        method: 'POST',
        body: JSON.stringify({ fieldAgentName, fieldNotes }),
      }),
    verifyAndPublishProperty: (id: string) =>
      request<any>(`/admin/properties/${id}/verify-and-publish`, { method: 'POST' }),
    rejectProperty: (id: string, reason: string) =>
      request<any>(`/admin/properties/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    // Property Management
    getPropertyManagementQueue: () => request<any[]>('/admin/property-management-review'),
    checkLocation: (id: string, matchesLocation: boolean, rejectMessage?: string) =>
      request<any>(`/admin/property-management/${id}/check-location`, {
        method: 'POST',
        body: JSON.stringify({ matchesLocation, rejectMessage }),
      }),
    contactOwner: (id: string, notes: string, assignedStaff?: string) =>
      request<any>(`/admin/property-management/${id}/contact-owner`, {
        method: 'POST',
        body: JSON.stringify({ notes, assignedStaff }),
      }),
    // Home Loans
    getHomeLoansQueue: () => request<any[]>('/admin/home-loans-review'),
    contactLoanUser: (id: string, notes: string, assignedStaff?: string) =>
      request<any>(`/admin/home-loans/${id}/contact-user`, {
        method: 'POST',
        body: JSON.stringify({ notes, assignedStaff }),
      }),
    // Rental Agreements
    getRentalAgreementsQueue: () => request<any[]>('/admin/rental-agreements-review'),
    prepareAndSendAgreement: (id: string, preparationNotes: string, documentUrl?: string) =>
      request<any>(`/admin/rental-agreements/${id}/prepare-and-send`, {
        method: 'POST',
        body: JSON.stringify({ preparationNotes, documentUrl }),
      }),
    // Owner Background
    getOwnerBackgroundQueue: () => request<any[]>('/admin/owner-background-review'),
    assignOwnerBgFieldWork: (id: string, fieldAgentName: string, fieldNotes?: string) =>
      request<any>(`/admin/owner-background/${id}/field-work`, {
        method: 'POST',
        body: JSON.stringify({ fieldAgentName, fieldNotes }),
      }),
    collectAndSendDigitalOwner: (id: string, summary: string, ownershipVerified = true, legalDisputeClear = true) =>
      request<any>(`/admin/owner-background/${id}/collect-and-send-digital`, {
        method: 'POST',
        body: JSON.stringify({ summary, ownershipVerified, legalDisputeClear }),
      }),
    // Aggregator & Real Admin Database Endpoints
    getAllRequests: (params?: { module?: string; status?: string; search?: string }) => {
      const q = new URLSearchParams();
      if (params?.module && params.module !== 'all') q.set('module', params.module);
      if (params?.status && params.status !== 'all') q.set('status', params.status);
      if (params?.search) q.set('search', params.search);
      const queryStr = q.toString() ? `?${q.toString()}` : '';
      return request<any[]>(`/admin/requests${queryStr}`);
    },
    getRequestById: (id: string) => request<any>(`/admin/requests/${id}`),
    getTeam: () => request<any[]>('/admin/team'),
    getListings: () => request<any[]>('/admin/listings'),
    getUsers: () => request<any[]>('/admin/users'),
    deleteProperty: (id: string) => request<any>(`/admin/properties/${id}`, { method: 'DELETE' }),
    getReports: () => request<any>('/admin/reports'),
    getNotifications: () => request<any[]>('/admin/notifications'),
  },
  notifications: {
    registerDeviceToken: (token: string, platform: string = 'android', userId?: string) =>
      request<{ success: boolean; message: string }>('/notifications/device-token', {
        method: 'POST',
        body: JSON.stringify({ token, platform, userId }),
      }),
    unregisterDeviceToken: (token: string) =>
      request<{ success: boolean; message: string }>('/notifications/device-token/unregister', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
    getMyDevices: () => request<any[]>('/notifications/my-devices'),
    checkHealth: () => request<any>('/notifications/health'),
    getUserNotifications: (userId?: string) =>
      request<any[]>(`/notifications/feed${userId ? `?userId=${encodeURIComponent(userId)}` : ''}`),
    markRead: (id: string, userId?: string) =>
      request<{ success: boolean }>('/notifications/read', {
        method: 'POST',
        body: JSON.stringify({ id, userId }),
      }),
    markAllRead: (ids?: string[], userId?: string) =>
      request<{ success: boolean }>('/notifications/read-all', {
        method: 'POST',
        body: JSON.stringify({ ids, userId }),
      }),
  },
};

export function isDummyNotification(item: any): boolean {
  if (!item) return true;
  if (item.id === 'welcome-1') return true;
  const text = `${item.title || ''} ${item.body || ''}`;
  return /socket\s*e2e|e2e\s*test|e2e\s*villa|dummy|sample\s*test|krishan|jhon\s*pent\s*house|mdr072/i.test(
    text,
  );
}
