import { UserProfile, Message, Invitation, Session, AppSettings, MessageType, MediaMeta } from '../types';

const TOKEN_KEY = 'hb_session_token';

export const tokenStorage = {
  get: (): string | null => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {}
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {}
  },
};

async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<any> {
  const token = tokenStorage.get();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Only set application/json if not FormData
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  // Auth
  getStatus: async (): Promise<{ initialized: boolean; appName: string }> => {
    const res = await fetch('/api/auth/status');
    return res.json();
  },

  setupBee: async (password: string, email?: string): Promise<{ success: boolean; token: string; user: UserProfile }> => {
    const data = await fetchWithAuth('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ password, email }),
    });
    if (data.token) tokenStorage.set(data.token);
    return data;
  },

  loginBee: async (password: string): Promise<{ success: boolean; token: string; user: UserProfile }> => {
    const data = await fetchWithAuth('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
    if (data.token) tokenStorage.set(data.token);
    return data;
  },

  validateInvite: async (token: string): Promise<{ valid: boolean; expiresAt?: string; createdBy?: string; error?: string }> => {
    const res = await fetch(`/api/auth/invite/validate?token=${encodeURIComponent(token)}`);
    return res.json();
  },

  claimInvite: async (token: string, displayName?: string, avatar?: string): Promise<{ success: boolean; token: string; user: UserProfile }> => {
    const data = await fetchWithAuth('/api/auth/invite/claim', {
      method: 'POST',
      body: JSON.stringify({ token, displayName, avatar }),
    });
    if (data.token) tokenStorage.set(data.token);
    return data;
  },

  getMe: async (): Promise<{ user: UserProfile; partner: UserProfile; settings: AppSettings }> => {
    return fetchWithAuth('/api/auth/me');
  },

  updateProfile: async (updates: Partial<UserProfile>): Promise<{ success: boolean; user: UserProfile }> => {
    return fetchWithAuth('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  logout: async (): Promise<{ success: boolean }> => {
    try {
      await fetchWithAuth('/api/auth/logout', { method: 'POST' });
    } catch {}
    tokenStorage.clear();
    return { success: true };
  },

  // Messages
  getMessages: async (params?: { limit?: number; before?: string; search?: string }): Promise<{ messages: Message[]; hasMore: boolean }> => {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.before) query.set('before', params.before);
    if (params?.search) query.set('search', params.search);
    return fetchWithAuth(`/api/messages?${query.toString()}`);
  },

  sendMessage: async (payload: { type?: MessageType; content?: string; media?: MediaMeta; replyToId?: string }): Promise<{ message: Message }> => {
    return fetchWithAuth('/api/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  editMessage: async (id: string, content: string): Promise<{ message: Message }> => {
    return fetchWithAuth(`/api/messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    });
  },

  deleteMessage: async (id: string, deleteForEveryone: boolean): Promise<{ message: Message }> => {
    return fetchWithAuth(`/api/messages/${id}?forEveryone=${deleteForEveryone}`, {
      method: 'DELETE',
    });
  },

  toggleReaction: async (id: string, emoji: string): Promise<{ message: Message }> => {
    return fetchWithAuth(`/api/messages/${id}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  },

  togglePin: async (id: string): Promise<{ message: Message }> => {
    return fetchWithAuth(`/api/messages/${id}/pin`, {
      method: 'POST',
    });
  },

  toggleFavorite: async (id: string): Promise<{ message: Message }> => {
    return fetchWithAuth(`/api/messages/${id}/favorite`, {
      method: 'POST',
    });
  },

  markRead: async (messageIds: string[]): Promise<{ updated: string[] }> => {
    return fetchWithAuth('/api/messages/read', {
      method: 'POST',
      body: JSON.stringify({ messageIds }),
    });
  },

  getPinnedMessages: async (): Promise<{ pinned: Message[] }> => {
    return fetchWithAuth('/api/messages/pinned');
  },

  getFavorites: async (): Promise<{ favorites: Message[] }> => {
    return fetchWithAuth('/api/messages/favorites');
  },

  getMediaBrowser: async (type?: MessageType): Promise<{ items: Message[] }> => {
    const url = type ? `/api/messages/media?type=${type}` : '/api/messages/media';
    return fetchWithAuth(url);
  },

  // Media upload
  uploadMedia: async (file: File | Blob, originalFilename?: string, duration?: number): Promise<{ success: boolean; media: MediaMeta }> => {
    const formData = new FormData();
    formData.append('file', file, originalFilename || 'recording.webm');
    if (duration) {
      formData.append('duration', String(duration));
    }
    return fetchWithAuth('/api/media/upload', {
      method: 'POST',
      body: formData,
    });
  },

  // Admin (Bee Only)
  getInvites: async (): Promise<{ invites: Invitation[] }> => {
    return fetchWithAuth('/api/admin/invites');
  },

  generateInvite: async (expiresInHours = 168): Promise<{ invite: Invitation; token: string; inviteUrl: string }> => {
    return fetchWithAuth('/api/admin/invites/generate', {
      method: 'POST',
      body: JSON.stringify({ expiresInHours }),
    });
  },

  revokeInvite: async (id: string): Promise<{ success: boolean }> => {
    return fetchWithAuth(`/api/admin/invites/${id}/revoke`, {
      method: 'POST',
    });
  },

  getSessions: async (): Promise<{ sessions: Session[] }> => {
    return fetchWithAuth('/api/admin/sessions');
  },

  revokeSession: async (id: string): Promise<{ success: boolean }> => {
    return fetchWithAuth(`/api/admin/sessions/${id}/revoke`, {
      method: 'POST',
    });
  },

  revokeHoneyAccess: async (): Promise<{ success: boolean; count: number }> => {
    return fetchWithAuth('/api/admin/sessions/revoke-honey', {
      method: 'POST',
    });
  },

  updateSettings: async (settings: Partial<AppSettings>): Promise<{ success: boolean; settings: AppSettings }> => {
    return fetchWithAuth('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
  },
};
