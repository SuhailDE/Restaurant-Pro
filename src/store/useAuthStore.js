import { create } from 'zustand';
import api, { extractErrorMessage } from '../services/api.js';
import { reconnectSocket } from '../services/socket.js';

export const useAuthStore = create((set) => ({
  user: null,
  isInitialized: false,
  isLoading: false,
  error: null,

  checkAuth: async () => {
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, isInitialized: true, error: null });
      return data.user;
    } catch {
      set({ user: null, isInitialized: true });
      return null;
    }
  },

  login: async (credentials) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.post('/auth/login', credentials);
      set({ user: data.user, isLoading: false, isInitialized: true });
      reconnectSocket();
      return { success: true, user: data.user };
    } catch (err) {
      const message = extractErrorMessage(err, 'Invalid credentials');
      set({ isLoading: false, error: message });
      return { success: false, message };
    }
  },

  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.post('/auth/register', payload);
      set({ user: data.user, isLoading: false, isInitialized: true });
      reconnectSocket();
      return { success: true, user: data.user };
    } catch (err) {
      const message = extractErrorMessage(err, 'Registration failed');
      set({ isLoading: false, error: message });
      return { success: false, message };
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      set({ user: null, error: null });
      reconnectSocket();
    }
  },

  updateProfile: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.put('/auth/profile', payload);
      set({ user: data.user, isLoading: false });
      return { success: true, user: data.user };
    } catch (err) {
      const message = extractErrorMessage(err, 'Profile update failed');
      set({ isLoading: false, error: message });
      return { success: false, message };
    }
  },

  clearError: () => set({ error: null }),
}));
