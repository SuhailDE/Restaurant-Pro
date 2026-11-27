import { create } from 'zustand';
import api, { extractErrorMessage } from '../services/api.js';

export const useOrderStore = create((set) => ({
  myOrders: [],
  allOrders: [],
  isLoading: false,
  error: null,

  fetchMyOrders: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get('/orders/my-orders', { params });
      set({ myOrders: data.orders || [], isLoading: false });
      return data;
    } catch (err) {
      set({ isLoading: false, error: extractErrorMessage(err, 'Failed to fetch your orders') });
      return null;
    }
  },

  fetchAllOrders: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get('/orders', { params });
      set({ allOrders: data.orders || [], isLoading: false });
      return data;
    } catch (err) {
      set({ isLoading: false, error: extractErrorMessage(err, 'Failed to load orders') });
      return null;
    }
  },

  upsertOrderLive: (order) => {
    if (!order || !order._id) return;
    set((state) => {
      const updateList = (list) => {
        const exists = list.some((o) => String(o._id) === String(order._id));
        if (exists) {
          return list.map((o) => (String(o._id) === String(order._id) ? order : o));
        }
        return [order, ...list];
      };
      return {
        allOrders: updateList(state.allOrders),
        myOrders: state.myOrders.some((o) => String(o._id) === String(order._id))
          ? updateList(state.myOrders)
          : state.myOrders,
      };
    });
  },
}));

export const useToastStore = create((set) => ({
  toasts: [],
  addToast: (message, type = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
