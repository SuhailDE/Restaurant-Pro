import { Eye, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import StatusText from '../../components/common/StatusText.jsx';
import api, { extractErrorMessage } from '../../services/api.js';
import { useToastStore } from '../../store/useOrderStore.js';
import { formatCurrency, formatDateTime } from '../../utils/formatters.js';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export default function AdminOrdersPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders', {
        params: {
          status: statusFilter,
          date: dateFilter,
          search: search.trim(),
          page,
          limit: 12,
        },
      });
      setOrders(data.orders || []);
      setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load orders'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadOrders, 150);
    return () => clearTimeout(t);
  }, [statusFilter, dateFilter, search, page]);

  const handleStatusUpdate = async (orderId, nextStatus) => {
    try {
      const { data } = await api.patch(`/orders/${orderId}/status`, { orderStatus: nextStatus });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      if (selectedOrder?._id === orderId) setSelectedOrder(data.order);
      addToast(`Order status updated to ${nextStatus}`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Update failed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18181B]">Order Management</h1>
          <p className="text-sm text-zinc-600">
            Search, filter by date, inspect receipts, and update fulfillment stages.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-zinc-500">
          {pagination.total} total orders
        </span>
      </div>

      {/* Filters */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search order #, phone, address..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
          >
            <option value="all">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3 flex gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="flex-1 px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="px-2.5 text-xs font-semibold text-zinc-600 hover:text-[#18181B] border border-zinc-200 rounded-lg cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Order #</th>
                <th className="px-5 py-3.5 font-semibold">Customer</th>
                <th className="px-5 py-3.5 font-semibold">Placed</th>
                <th className="px-5 py-3.5 font-semibold">Payment</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Total</th>
                <th className="px-5 py-3.5 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-zinc-400">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-zinc-500">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-zinc-50/70">
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#18181B]">
                      {ord.orderNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#18181B]">{ord.user?.name || 'Guest'}</p>
                      <p className="text-xs text-zinc-500 font-mono">{ord.phone}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-zinc-500">
                      {formatDateTime(ord.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-mono uppercase text-zinc-600">
                      {ord.paymentMethod} · {ord.paymentStatus}
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={ord.orderStatus}
                        onChange={(e) => handleStatusUpdate(ord._id, e.target.value)}
                        className="px-2.5 py-1 text-xs font-semibold border border-zinc-200 rounded-md bg-white focus:outline-none focus:border-[#EA580C]"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold">
                      {formatCurrency(ord.totalAmount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="px-5 py-3 border-t border-zinc-200 flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 border border-zinc-200 rounded-md disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="font-mono text-zinc-500">
              Page {pagination.page} of {pagination.pages}
            </span>
            <button
              type="button"
              disabled={page >= pagination.pages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 border border-zinc-200 rounded-md disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 border border-zinc-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <h3 className="font-mono text-lg font-bold text-[#18181B]">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-zinc-500">{formatDateTime(selectedOrder.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-zinc-400 hover:text-[#18181B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm space-y-1">
              <p>
                <strong>Customer:</strong> {selectedOrder.user?.name} ({selectedOrder.phone})
              </p>
              <p>
                <strong>Address:</strong> {selectedOrder.deliveryAddress}
              </p>
              {selectedOrder.notes && (
                <p>
                  <strong>Notes:</strong> {selectedOrder.notes}
                </p>
              )}
              <div className="pt-1">
                <StatusText status={selectedOrder.orderStatus} />
              </div>
            </div>

            <ul className="divide-y divide-zinc-100 text-sm border-t border-b border-zinc-100">
              {(selectedOrder.items || []).map((item, idx) => (
                <li key={idx} className="py-2.5 flex justify-between">
                  <span>
                    <strong className="font-mono">{item.quantity}×</strong> {item.name}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="text-sm space-y-1">
              <div className="flex justify-between text-zinc-500">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCurrency(selectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">{formatCurrency(selectedOrder.deliveryFee)}</span>
              </div>
              {selectedOrder.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({selectedOrder.couponCode})</span>
                  <span className="font-mono tabular-nums">-{formatCurrency(selectedOrder.discount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-[#18181B] pt-2 border-t border-zinc-100">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
