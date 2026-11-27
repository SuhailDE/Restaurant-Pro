import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const FREE_DELIVERY_THRESHOLD = 45;
const STANDARD_DELIVERY_FEE = 4.99;

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      coupon: null,
      discount: 0,
      isDrawerOpen: false,

      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      toggleDrawer: () => set((state) => ({ isDrawerOpen: !state.isDrawerOpen })),

      addItem: (food, quantity = 1) => {
        const qty = Math.max(1, Number(quantity) || 1);
        set((state) => {
          const existing = state.items.find((i) => i.food === food._id);
          let nextItems;
          if (existing) {
            nextItems = state.items.map((i) =>
              i.food === food._id ? { ...i, quantity: Math.min(50, i.quantity + qty) } : i
            );
          } else {
            nextItems = [
              ...state.items,
              {
                food: food._id,
                name: food.name,
                price: Number(food.price),
                image: food.image,
                categoryName: food.category?.name || '',
                quantity: qty,
              },
            ];
          }
          return { items: nextItems };
        });
      },

      removeItem: (foodId) =>
        set((state) => ({
          items: state.items.filter((i) => i.food !== foodId),
        })),

      updateQuantity: (foodId, quantity) => {
        const nextQty = Number(quantity);
        if (nextQty <= 0) {
          get().removeItem(foodId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.food === foodId ? { ...i, quantity: Math.min(50, nextQty) } : i
          ),
        }));
      },

      applyCoupon: (coupon, discount) => set({ coupon, discount: Number(discount) || 0 }),
      clearCoupon: () => set({ coupon: null, discount: 0 }),

      clearCart: () => set({ items: [], coupon: null, discount: 0 }),

      getTotals: () => {
        const { items, coupon } = get();
        const subtotal = Number(
          items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0).toFixed(2)
        );
        const deliveryFee =
          subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;

        let discount = 0;
        if (coupon && subtotal >= (coupon.minimumOrder || 0)) {
          discount =
            coupon.discountType === 'percentage'
              ? Number(((subtotal * Number(coupon.discountValue)) / 100).toFixed(2))
              : Math.min(subtotal, Number(coupon.discountValue));
        }

        const total = Number(Math.max(0, subtotal + deliveryFee - discount).toFixed(2));
        const itemCount = items.reduce((sum, item) => sum + Number(item.quantity), 0);

        return {
          subtotal,
          deliveryFee,
          discount,
          total,
          itemCount,
          freeDeliveryRemaining: Math.max(0, Number((FREE_DELIVERY_THRESHOLD - subtotal).toFixed(2))),
        };
      },
    }),
    {
      name: 'restaurantpro-cart-storage',
      partialize: (state) => ({
        items: state.items,
        coupon: state.coupon,
        discount: state.discount,
      }),
    }
  )
);
