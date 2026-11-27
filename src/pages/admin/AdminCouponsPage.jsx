import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api.js';
import { useToastStore } from '../../store/useOrderStore.js';
import { formatCurrency } from '../../utils/formatters.js';

export default function AdminCouponsPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [coupons, setCoupons] = useState([]);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState('percentage');
  const [discountValue, setDiscountValue] = useState(15);
  const [minimumOrder, setMinimumOrder] = useState(25);
  const [expiryDate, setExpiryDate] = useState(
    new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );

  useEffect(() => {
    (async () => {
      const { data } = await api.get('/coupons');
      setCoupons(data.coupons || []);
    })();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/coupons', {
        code,
        discountType,
        discountValue: Number(discountValue),
        minimumOrder: Number(minimumOrder),
        expiryDate,
      });
      setCoupons((prev) => [data.coupon, ...prev]);
      setCode('');
      addToast(`Coupon ${data.coupon.code} created`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not create coupon'), 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/coupons/${id}`);
      setCoupons((prev) => prev.filter((c) => c._id !== id));
      addToast('Coupon deleted');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Delete failed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#18181B]">Promo Coupons</h1>
        <p className="text-sm text-zinc-600">
          Configure discount codes validated server-side during cart and checkout.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 bg-white border border-zinc-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#18181B]">Create Coupon</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Code *</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SUMMER20"
              className="w-full px-3 py-2 text-sm font-mono uppercase border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed ($)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Value</label>
              <input
                type="number"
                min="1"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Min Order ($)</label>
              <input
                type="number"
                min="0"
                value={minimumOrder}
                onChange={(e) => setMinimumOrder(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Expires</label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Coupon
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-2xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Code</th>
                <th className="px-5 py-3.5 font-semibold">Discount</th>
                <th className="px-5 py-3.5 font-semibold">Min Order</th>
                <th className="px-5 py-3.5 font-semibold">Used</th>
                <th className="px-5 py-3.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td className="px-5 py-3.5 font-mono font-bold text-[#18181B]">{c.code}</td>
                  <td className="px-5 py-3.5 font-mono">
                    {c.discountType === 'percentage'
                      ? `${c.discountValue}%`
                      : formatCurrency(c.discountValue)}
                  </td>
                  <td className="px-5 py-3.5 font-mono">{formatCurrency(c.minimumOrder)}</td>
                  <td className="px-5 py-3.5 font-mono tabular-nums">
                    {c.usedCount || 0} / {c.usageLimit}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(c._id)}
                      className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
