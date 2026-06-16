// Author: Habib Ismail Al Qadri
const API_BASE = import.meta.env.VITE_API_URL || '';

function getToken(): string | null {
  return localStorage.getItem('token');
}

async function request(path: string, options: RequestInit = {}): Promise<any> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ========== Auth ==========
export const api = {
  auth: {
    login: (email: string, password: string) =>
      request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

    register: (email: string, password: string, displayName?: string) =>
      request('/api/auth/register', { method: 'POST', body: JSON.stringify({ email, password, displayName }) }),

    me: () => request('/api/auth/me'),

    updateProfile: (displayName: string) =>
      request('/api/auth/profile', { method: 'PUT', body: JSON.stringify({ displayName }) }),
  },

  // ========== News ==========
  news: {
    list: () => request('/api/news'),

    publicList: () => request('/api/news/public'),

    create: (data: any) =>
      request('/api/news', { method: 'POST', body: JSON.stringify(data) }),

    update: (id: number, data: any) =>
      request(`/api/news/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

    delete: (id: number) =>
      request(`/api/news/${id}`, { method: 'DELETE' }),

    view: (id: number) =>
      request(`/api/news/${id}/view`, { method: 'POST' }),
  },

  // ========== Stats ==========
  stats: () => request('/api/stats'),

  // ========== AI Generate ==========
  generate: (data: any) =>
    request('/api/generate', { method: 'POST', body: JSON.stringify(data) }),

  // ========== Admin ==========
  admin: {
    users: () => request('/api/admin/users'),
    deleteUser: (id: number) => request(`/api/admin/users/${id}`, { method: 'DELETE' }),
    stats: () => request('/api/admin/stats'),
  },
};
