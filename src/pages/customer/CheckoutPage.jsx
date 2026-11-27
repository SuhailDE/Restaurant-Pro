import { Banknote, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import api, { extractErrorMessage } from '../../services/api.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useCartStore } from '../../store/useCartStore.js';
import { useToastStore } from '../../store/useOrderStore.js';
import { formatCurrency } from '../../utils/formatters.js';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { items, coupon, clearCart, getTotals } = useCartStore();
  const addToast = useToastStore((s) => s.addToast);

  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('424');
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKeyRef = useRef(`ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      deliveryAddress: user?.address || '',
      phone: user?.phone || '',
      notes: '',
    },
  });

  useEffect(() => {
    if (user) {
      if (user.address) setValue('deliveryAddress', user.address);
      if (user.phone) setValue('phone', user.phone);
    }
  }, [user, setValue]);

  const totals = getTotals();

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#18181B]">Your cart is empty</h1>
        <p className="text-sm text-zinc-600 mt-2">
          Add dishes from our menu before proceeding to checkout.
        </p>
        <Link
          to="/menu"
          className="inline-block mt-6 px-6 py-3 text-sm font-semibold rounded-lg bg-[#EA580C] text-white"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  const onSubmit = async (values) => {
    if (submitting) return;
    setSubmitting(true);

    try {
      const orderItems = items.map((i) => ({ food: i.food, quantity: i.quantity }));
      let paymentIntentId = '';
      let cardLast4 = '';

      if (paymentMethod === 'stripe') {
        const cleanDigits = cardNumber.replace(/\D/g, '');
        if (cleanDigits.length < 12) {
          addToast('Please enter a valid test card number', 'error');
          setSubmitting(false);
          return;
        }
        cardLast4 = cleanDigits.slice(-4);
        const intentRes = await api.post('/orders/create-payment-intent', {
          items: orderItems,
          couponCode: coupon?.code || '',
        });
        paymentIntentId = intentRes.data.paymentIntentId;
      }

      const { data } = await api.post('/orders', {
        items: orderItems,
        deliveryAddress: values.deliveryAddress,
        phone: values.phone,
        notes: values.notes,
        couponCode: coupon?.code || '',
        paymentMethod,
        paymentIntentId,
        cardLast4,
        idempotencyKey: idempotencyKeyRef.current,
      });

      clearCart();
      addToast(`Order ${data.order.orderNumber} confirmed`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      addToast(extractErrorMessage(err, 'Checkout failed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-[#18181B]">Checkout</h1>
        <p className="text-sm text-zinc-600 mt-1">
          Verify your delivery details and complete payment securely.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Customer & Delivery Info */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#18181B]">Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">Customer</label>
                <p className="text-sm font-medium text-[#18181B] px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-lg">
                  {user?.name} ({user?.email})
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">
                  Contact Number *
                </label>
                <input
                  type="tel"
                  {...register('phone', { required: 'Contact phone is required', minLength: 7 })}
                  placeholder="+1 (415) 555-0144"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
                />
                {errors.phone && (
                  <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1">
                Delivery Address *
              </label>
              <input
                type="text"
                {...register('deliveryAddress', {
                  required: 'Delivery address is required',
                  minLength: { value: 5, message: 'Enter full street address' },
                })}
                placeholder="Street address, apartment/suite, city"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
              />
              {errors.deliveryAddress && (
                <p className="text-xs text-red-600 mt-1">{errors.deliveryAddress.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1">
                Delivery &amp; Kitchen Instructions
              </label>
              <textarea
                rows={2}
                {...register('notes')}
                placeholder="Gate code, utensils request, spice preference..."
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          {/* Payment Method Selection */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-semibold text-[#18181B]">Payment Method</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('stripe')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  paymentMethod === 'stripe'
                    ? 'border-[#EA580C] bg-[#EA580C]/5'
                    : 'border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <div className="flex items-center gap-2.5 font-semibold text-sm text-[#18181B]">
                  <CreditCard className="w-4 h-4 text-[#EA580C]" />
                  Stripe Card (Test Mode)
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  Instant server-verified card authorization
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  paymentMethod === 'cod'
                    ? 'border-[#EA580C] bg-[#EA580C]/5'
                    : 'border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <div className="flex items-center gap-2.5 font-semibold text-sm text-[#18181B]">
                  <Banknote className="w-4 h-4 text-[#EA580C]" />
                  Cash on Delivery
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  Pay courier upon order arrival
                </p>
              </button>
            </div>

            {paymentMethod === 'stripe' && (
              <div className="bg-[#FAFAF9] border border-zinc-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#18181B]">
                    <Lock className="w-3.5 h-3.5 text-[#EA580C]" />
                    Test Card Details
                  </span>
                  <span className="font-mono">4242 •••• •••• 4242</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Expiry</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">CVC</label>
                    <input
                      type="text"
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-[#18181B]">Order Summary</h2>

          <ul className="divide-y divide-zinc-100 max-h-72 overflow-y-auto">
            {items.map((item) => (
              <li key={item.food} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#18181B] truncate">{item.name}</p>
                  <p className="text-xs font-mono text-zinc-500">Qty {item.quantity}</p>
                </div>
                <span className="font-mono tabular-nums font-medium text-[#18181B] shrink-0">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-zinc-200 space-y-2 text-sm">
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
                <span>Promo ({coupon?.code})</span>
                <span className="font-mono tabular-nums">-{formatCurrency(totals.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-[#18181B] pt-2 border-t border-zinc-200">
              <span>Total Due</span>
              <span className="font-mono tabular-nums">{formatCurrency(totals.total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 rounded-lg bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Processing Order...'
              : `Place Order · ${formatCurrency(totals.total)}`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-zinc-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Totals and discounts are verified on the server.
          </p>
        </div>
      </form>
    </div>
  );
}
