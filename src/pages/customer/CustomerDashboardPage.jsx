import { CalendarClock, ClipboardList, LogOut, Star, User as UserIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StatusText from '../../components/common/StatusText.jsx';
import api, { extractErrorMessage } from '../../services/api.js';
import { getSocket } from '../../services/socket.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useOrderStore, useToastStore } from '../../store/useOrderStore.js';
import { formatCurrency, formatDateTime } from '../../utils/formatters.js';

const ORDER_STEPS = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered'];

export default function CustomerDashboardPage() {
  const navigate = useNavigate();
  const { user, logout, updateProfile } = useAuthStore();
  const { myOrders, fetchMyOrders, upsertOrderLive, isLoading } = useOrderStore();
  const addToast = useToastStore((s) => s.addToast);

  const [activeTab, setActiveTab] = useState('orders');
  const [reservations, setReservations] = useState([]);
  const [loadingRes, setLoadingRes] = useState(false);

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    fetchMyOrders();
    (async () => {
      setLoadingRes(true);
      try {
        const { data } = await api.get('/reservations/my-reservations');
        setReservations(data.reservations || []);
      } finally {
        setLoadingRes(false);
      }
    })();

    const socket = getSocket();
    const handleOrderUpdate = (updated) => {
      upsertOrderLive(updated);
      addToast(`Order ${updated.orderNumber} is now ${updated.orderStatus}`);
    };
    const handleResUpdate = (updatedRes) => {
      setReservations((prev) =>
        prev.some((r) => r._id === updatedRes._id)
          ? prev.map((r) => (r._id === updatedRes._id ? updatedRes : r))
          : [updatedRes, ...prev]
      );
    };

    socket.on('order:statusUpdated', handleOrderUpdate);
    socket.on('reservation:updated', handleResUpdate);
    return () => {
      socket.off('order:statusUpdated', handleOrderUpdate);
      socket.off('reservation:updated', handleResUpdate);
    };
  }, [fetchMyOrders, upsertOrderLive, addToast]);

  const handleCancelOrder = async (orderId) => {
    try {
      const { data } = await api.patch(`/orders/${orderId}/cancel`);
      upsertOrderLive(data.order);
      addToast('Order cancelled');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not cancel order'), 'error');
    }
  };

  const handleCancelReservation = async (resId) => {
    try {
      const { data } = await api.patch(`/reservations/${resId}/status`, { status: 'Cancelled' });
      setReservations((prev) => prev.map((r) => (r._id === resId ? data.reservation : r)));
      addToast('Reservation cancelled');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not cancel reservation'), 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateProfile({ name, phone, address });
    setSavingProfile(false);
    if (res.success) addToast('Profile saved');
    else addToast(res.message, 'error');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    try {
      await api.post('/reviews', {
        food: reviewTarget.foodId,
        order: reviewTarget.orderId,
        rating: reviewRating,
        comment: reviewComment,
      });
      addToast('Thank you for reviewing your dish');
      setReviewTarget(null);
      setReviewComment('');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to submit review'), 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#18181B]">
            Welcome, {user?.name}
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Track live kitchen progress, manage reservations, and update delivery details.
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-lg cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 py-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-[#18181B] text-white'
              : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-300'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          My Orders ({myOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reservations')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
            activeTab === 'reservations'
              ? 'bg-[#18181B] text-white'
              : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-300'
          }`}
        >
          <CalendarClock className="w-4 h-4" />
          Reservations ({reservations.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-[#18181B] text-white'
              : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-300'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          Profile Settings
        </button>
      </div>

      {/* Tab 1: Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {isLoading ? (
            <div className="h-48 bg-white border border-zinc-200 rounded-xl animate-pulse" />
          ) : myOrders.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
              <p className="text-base font-semibold text-[#18181B]">No orders placed yet</p>
              <p className="text-sm text-zinc-500 mt-1">
                Explore the menu and place your first order for hot delivery.
              </p>
              <Link
                to="/menu"
                className="inline-block mt-4 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#EA580C] text-white"
              >
                Explore Menu
              </Link>
            </div>
          ) : (
            myOrders.map((order) => {
              const stepIdx = ORDER_STEPS.indexOf(order.orderStatus);
              const isActive = !['Delivered', 'Cancelled'].includes(order.orderStatus);
              return (
                <div
                  key={order._id}
                  className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                    <div>
                      <p className="font-mono text-sm font-bold text-[#18181B]">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {formatDateTime(order.createdAt)} <span aria-hidden="true">·</span>{' '}
                        {order.paymentMethod === 'stripe' ? 'Card Paid' : 'Cash on Delivery'}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusText status={order.orderStatus} />
                      <span className="text-base font-bold font-mono tabular-nums text-[#18181B]">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Live Order Progress Stepper */}
                  {isActive && stepIdx >= 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {ORDER_STEPS.map((step, i) => (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              i <= stepIdx ? 'bg-[#EA580C]' : 'bg-zinc-200'
                            }`}
                          />
                          <p
                            className={`text-[11px] font-medium ${
                              i <= stepIdx ? 'text-[#18181B]' : 'text-zinc-400'
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <ul className="divide-y divide-zinc-100 text-sm">
                    {(order.items || []).map((item, idx) => (
                      <li key={idx} className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-zinc-700">
                          <strong className="font-mono text-[#18181B]">{item.quantity}×</strong>{' '}
                          {item.name}
                        </span>
                        <div className="flex items-center gap-3">
                          {order.orderStatus === 'Delivered' && (
                            <button
                              type="button"
                              onClick={() =>
                                setReviewTarget({
                                  foodId: typeof item.food === 'object' ? item.food._id : item.food,
                                  foodName: item.name,
                                  orderId: order._id,
                                })
                              }
                              className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                            >
                              Write Review
                            </button>
                          )}
                          <span className="font-mono tabular-nums text-zinc-600">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-100 text-xs text-zinc-500">
                    <span>Delivery to: {order.deliveryAddress}</span>
                    {['Pending', 'Confirmed'].includes(order.orderStatus) && (
                      <button
                        type="button"
                        onClick={() => handleCancelOrder(order._id)}
                        className="text-red-600 font-semibold hover:underline cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Reservations */}
      {activeTab === 'reservations' && (
        <div className="space-y-4">
          {loadingRes ? (
            <div className="h-40 bg-white border border-zinc-200 rounded-xl animate-pulse" />
          ) : reservations.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
              <p className="text-base font-semibold text-[#18181B]">No reservations yet</p>
              <Link
                to="/reservations"
                className="inline-block mt-4 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#EA580C] text-white"
              >
                Book a Table
              </Link>
            </div>
          ) : (
            <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Code</th>
                    <th className="px-5 py-3.5 font-semibold">Date &amp; Time</th>
                    <th className="px-5 py-3.5 font-semibold">Guests</th>
                    <th className="px-5 py-3.5 font-semibold">Table</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {reservations.map((res) => (
                    <tr key={res._id}>
                      <td className="px-5 py-4 font-mono font-semibold text-[#18181B]">
                        {res.reservationCode}
                      </td>
                      <td className="px-5 py-4 font-mono tabular-nums text-zinc-700">
                        {res.date} · {res.time}
                      </td>
                      <td className="px-5 py-4 font-mono tabular-nums">{res.numberOfGuests}</td>
                      <td className="px-5 py-4 font-mono">{res.tableNumber || 'TBD'}</td>
                      <td className="px-5 py-4 font-semibold text-[#18181B]">{res.status}</td>
                      <td className="px-5 py-4 text-right">
                        {['Pending', 'Confirmed'].includes(res.status) && (
                          <button
                            type="button"
                            onClick={() => handleCancelReservation(res._id)}
                            className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Profile */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-4"
        >
          <h2 className="text-lg font-semibold text-[#18181B]">Profile Details</h2>
          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1">
              Default Delivery Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] cursor-pointer"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Order Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-zinc-200"
          >
            <h3 className="text-lg font-semibold text-[#18181B]">
              Review {reviewTarget.foodName}
            </h3>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setReviewRating(s)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${
                      s <= reviewRating ? 'fill-[#FACC15] text-[#FACC15]' : 'text-zinc-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              minLength={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your thoughts on this dish..."
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#EA580C] text-white rounded-lg cursor-pointer"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
