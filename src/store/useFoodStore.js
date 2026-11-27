import { create } from 'zustand';
import api, { extractErrorMessage } from '../services/api.js';

export const useFoodStore = create((set) => ({
  foods: [],
  categories: [],
  pagination: { total: 0, page: 1, pages: 1 },
  isLoading: false,
  error: null,

  fetchCategories: async () => {
    try {
      const { data } = await api.get('/categories');
      set({ categories: data.categories || [] });
      return data.categories || [];
    } catch {
      return [];
    }
  },

  fetchFoods: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get('/foods', { params });
      set({
        foods: data.foods || [],
        pagination: data.pagination || { total: 0, page: 1, pages: 1 },
        isLoading: false,
      });
      return data.foods || [];
    } catch (err) {
      set({ isLoading: false, error: extractErrorMessage(err, 'Unable to load menu') });
      return [];
    }
  },
}));
