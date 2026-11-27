import { AlertTriangle, Check, Clock, Flame, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api.js';
import { getSocket } from '../../services/socket.js';
import { useOrderStore, useToastStore } from '../../store/useOrderStore.js';
import { formatDateTime, formatRelativeTime } from '../../utils/formatters.js';

const KITCHEN_COLUMNS = ['Pending', 'Confirmed', 'Preparing', 'Ready'];

export default function KitchenDashboardPage() {
  const { allOrders, fetchAllOrders, upsertOrderLive, isLoading } = useOrderStore();
  const addToast = useToastStore((s) => s.addToast);
  const [filter, setFilter] = useState('active');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    fetchAllOrders({ limit: 50 });

    const socket = getSocket();
    const onCreated = (order) => {
      upsertOrderLive(order);
      addToast(`New incoming order ${order.orderNumber}`);
    };
    const onUpdated = (order) => {
      upsertOrderLive(order);
    };

    socket.on('order:created', onCreated);
    socket.on('order:statusUpdated', onUpdated);
    return () => {
      socket.off('order:created', onCreated);
      socket.off('order:statusUpdated', onUpdated);
    };
  }, [fetchAllOrders, upsertOrderLive, addToast]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const { data } = await api.patch(`/orders/${orderId}/status`, { orderStatus: nextStatus });
      upsertOrderLive(data.order);
      addToast(`Order ${data.order.orderNumber} marked ${nextStatus}`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to update status'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleTogglePriority = async (order) => {
    try {
      const { data } = await api.patch(`/orders/${order._id}/status`, {
        priority: !order.priority,
      });
      upsertOrderLive(data.order);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to update priority'), 'error');
    }
  };

  const activeOrders = allOrders
    .filter((o) => KITCHEN_COLUMNS.includes(o.orderStatus))
    .sort((a, b) => {
      if (Boolean(a.priority) !== Boolean(b.priority)) return a.priority ? -1 : 1;
      if (a.orderStatus === 'Pending' && b.orderStatus !== 'Pending') return -1;
      if (b.orderStatus === 'Pending' && a.orderStatus !== 'Pending') return 1;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

  const filteredOrders =
    filter === 'active'
      ? activeOrders
      : activeOrders.filter((o) => o.orderStatus === filter);

  const counts = {
    Pending: activeOrders.filter((o) => o.orderStatus === 'Pending').length,
    Confirmed: activeOrders.filter((o) => o.orderStatus === 'Confirmed').length,
    Preparing: activeOrders.filter((o) => o.orderStatus === 'Preparing').length,
    Ready: activeOrders.filter((o) => o.orderStatus === 'Ready').length,
  };

  return (
    <div className="space-y-6">
      {/* Top Control Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Kitchen Display System</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Priority and pending tickets appear first. Updates sync across customer &amp; admin screens.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('active')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              filter === 'active'
                ? 'bg-[#EA580C] text-white'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:bg-zinc-800'
            }`}
          >
            All Active ({activeOrders.length})
          </button>
          {KITCHEN_COLUMNS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                filter === st
                  ? 'bg-white text-[#18181B]'
                  : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:bg-zinc-800'
              }`}
            >
              {st} ({counts[st]})
            </button>
          ))}
          <button
            type="button"
            onClick={() => fetchAllOrders({ limit: 50 })}
            className="p-2 text-zinc-300 bg-zinc-900 border border-zinc-800 rounded-lg hover:bg-zinc-800 cursor-pointer"
            title="Refresh Queue"
            aria-label="Refresh Queue"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Ticket Grid */}
      {isLoading && activeOrders.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-zinc-900 border border-zinc-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-[#18181B] border border-zinc-800 rounded-2xl p-14 text-center">
          <p className="text-base font-semibold text-white">Kitchen queue is clear</p>
          <p className="text-sm text-zinc-400 mt-1">
            New incoming orders will appear here automatically as customers check out.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredOrders.map((order) => (
            <div
              key={order._id}
              className={`flex flex-col rounded-xl border p-5 space-y-4 ${
                order.priority
                  ? 'bg-[#1F1A17] border-[#EA580C]'
                  : 'bg-[#18181B] border-zinc-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-white">
                      {order.orderNumber}
                    </span>
                    {order.priority && (
                      <span className="text-[11px] font-semibold text-[#FACC15] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Priority
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {order.user?.name || 'Customer'} <span aria-hidden="true">·</span>{' '}
                    <span className="font-mono tabular-nums">
                      {formatRelativeTime(order.createdAt)}
                    </span>
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-xs font-semibold text-[#FACC15] block">
                    {order.orderStatus}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-500 flex items-center gap-1 justify-end mt-0.5">
                    <Clock className="w-3 h-3" />
                    {formatDateTime(order.createdAt)}
                  </span>
                </div>
              </div>

              {/* Ticket Items */}
              <ul className="space-y-2.5 flex-1">
                {(order.items || []).map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start justify-between gap-3 text-sm text-zinc-200"
                  >
                    <span>
                      <strong className="font-mono text-[#EA580C] text-base mr-2">
                        {item.quantity}×
                      </strong>
                      {item.name}
                    </span>
                  </li>
                ))}
              </ul>

              {order.notes && (
                <div className="bg-zinc-900/90 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-amber-200">
                  Note: {order.notes}
                </div>
              )}

              {/* Staff Actions */}
              <div className="pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleTogglePriority(order)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    order.priority
                      ? 'border-[#FACC15]/50 text-[#FACC15] bg-[#FACC15]/10'
                      : 'border-zinc-700 text-zinc-400 hover:text-white'
                  }`}
                >
                  {order.priority ? 'Unpin Priority' : 'Prioritize'}
                </button>

                <div className="flex items-center gap-2">
                  {order.orderStatus === 'Pending' && (
                    <button
                      type="button"
                      disabled={updatingId === order._id}
                      onClick={() => handleStatusChange(order._id, 'Confirmed')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-500 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Accept Order
                    </button>
                  )}
                  {order.orderStatus === 'Confirmed' && (
                    <button
                      type="button"
                      disabled={updatingId === order._id}
                      onClick={() => handleStatusChange(order._id, 'Preparing')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] transition-colors cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      Start Preparing
                    </button>
                  )}
                  {order.orderStatus === 'Preparing' && (
                    <button
                      type="button"
                      disabled={updatingId === order._id}
                      onClick={() => handleStatusChange(order._id, 'Ready')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark Ready
                    </button>
                  )}
                  {order.orderStatus === 'Ready' && (
                    <button
                      type="button"
                      disabled={updatingId === order._id}
                      onClick={() => handleStatusChange(order._id, 'Out for Delivery')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-700 text-white hover:bg-zinc-600 transition-colors cursor-pointer"
                    >
                      Dispatch Courier
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
