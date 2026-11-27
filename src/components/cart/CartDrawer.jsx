import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { extractErrorMessage } from '../../services/api.js';
import { useCartStore } from '../../store/useCartStore.js';
import { useToastStore } from '../../store/useOrderStore.js';
import { formatCurrency } from '../../utils/formatters.js';
import SafeImage from '../common/SafeImage.jsx';

export default function CartDrawer() {
  const navigate = useNavigate();
  const {
    items,
    coupon,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    applyCoupon,
    clearCoupon,
    getTotals,
  } = useCartStore();
  const addToast = useToastStore((s) => s.addToast);

  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  if (!isDrawerOpen) return null;

  const totals = getTotals();

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    try {
      const { data } = await api.post('/coupons/validate', {
        code: couponInput.trim(),
        subtotal: totals.subtotal,
      });
      applyCoupon(data.coupon, data.discount);
      addToast(`Coupon ${data.coupon.code} applied`);
      setCouponInput('');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Invalid coupon code'), 'error');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/45 transition-opacity"
        onClick={closeDrawer}
        aria-hidden="true"
      />
      <aside
        className="relative w-full max-w-md bg-[#FAFAF9] h-full flex flex-col border-l border-zinc-200 shadow-2xl z-10"
        aria-label="Shopping cart"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#EA580C]" />
            <h2 className="text-lg font-semibold text-[#18181B] font-sans">
              Your Order ({totals.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="p-2 text-zinc-500 hover:text-[#18181B] rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-xl bg-stone-100 flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-zinc-400" />
              </div>
              <p className="text-base font-semibold text-[#18181B]">Your cart is empty</p>
              <p className="text-sm text-zinc-500 mt-1 max-w-xs">
                Explore our wood-fired pizzas, handmade pastas, and coastal bowls to start an order.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/menu');
                }}
                className="mt-5 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] transition-colors cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              {totals.freeDeliveryRemaining > 0 ? (
                <div className="bg-white border border-zinc-200 rounded-lg px-4 py-3 text-xs text-zinc-600">
                  Add <span className="font-semibold font-mono tabular-nums text-[#18181B]">{formatCurrency(totals.freeDeliveryRemaining)}</span> more for complimentary delivery.
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs font-medium text-emerald-800">
                  Complimentary delivery unlocked on this order.
                </div>
              )}

              <ul className="divide-y divide-zinc-200">
                {items.map((item) => (
                  <li key={item.food} className="py-4 flex gap-4">
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      fallbackTitle={item.name}
                      className="w-20 h-16 rounded-lg object-cover shrink-0 bg-stone-100"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#18181B] truncate">
                          {item.name}
                        </h4>
                        <button
                          type="button"
                          onClick={() => removeItem(item.food)}
                          className="text-zinc-400 hover:text-red-600 transition-colors p-0.5 cursor-pointer"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs font-mono tabular-nums text-zinc-500 mt-0.5">
                        {formatCurrency(item.price)} each
                      </p>

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-white">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.food, item.quantity - 1)}
                            className="p-1.5 text-zinc-600 hover:text-[#18181B] cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-mono tabular-nums font-semibold text-[#18181B]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.food, item.quantity + 1)}
                            className="p-1.5 text-zinc-600 hover:text-[#18181B] cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold font-mono tabular-nums text-[#18181B]">
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-zinc-200 bg-white px-6 py-5 space-y-4">
            {coupon ? (
              <div className="flex items-center justify-between bg-stone-50 border border-zinc-200 rounded-lg px-3.5 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#18181B]">
                  <Tag className="w-3.5 h-3.5 text-[#EA580C]" />
                  Code <strong className="font-mono">{coupon.code}</strong> applied
                </span>
                <button
                  type="button"
                  onClick={clearCoupon}
                  className="text-zinc-500 hover:text-red-600 font-medium cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (e.g. WELCOME15)"
                  className="flex-1 px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
                />
                <button
                  type="submit"
                  disabled={couponLoading}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-300 text-[#18181B] hover:bg-zinc-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {couponLoading ? 'Checking...' : 'Apply'}
                </button>
              </form>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Delivery Fee</span>
                <span className="font-mono tabular-nums">
                  {totals.deliveryFee === 0 ? 'Free' : formatCurrency(totals.deliveryFee)}
                </span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">-{formatCurrency(totals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-[#18181B] pt-2 border-t border-zinc-200">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatCurrency(totals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3 px-5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
