import { Eye, EyeOff, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api.js';
import { useToastStore } from '../../store/useOrderStore.js';
import { formatDateTime } from '../../utils/formatters.js';

export default function AdminReviewsPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/reviews', { params: { includeHidden: 'true', limit: 50 } });
        setReviews(data.reviews || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleModerate = async (rev) => {
    try {
      const { data } = await api.patch(`/reviews/${rev._id}/moderate`, {
        isApproved: !rev.isApproved,
      });
      setReviews((prev) =>
        prev.map((r) => (r._id === rev._id ? { ...r, isApproved: data.review.isApproved } : r))
      );
      addToast(data.review.isApproved ? 'Review approved' : 'Review hidden from storefront');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Moderation failed'), 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/reviews/${id}`);
      setReviews((prev) => prev.filter((r) => r._id !== id));
      addToast('Review deleted');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Delete failed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#18181B]">Review Moderation</h1>
        <p className="text-sm text-zinc-600">
          Approve, hide, or remove inappropriate customer dish reviews.
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
            <tr>
              <th className="px-5 py-3.5 font-semibold">Guest &amp; Dish</th>
              <th className="px-5 py-3.5 font-semibold">Rating</th>
              <th className="px-5 py-3.5 font-semibold">Comment</th>
              <th className="px-5 py-3.5 font-semibold">Visibility</th>
              <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-zinc-400">
                  Loading reviews...
                </td>
              </tr>
            ) : (
              reviews.map((rev) => (
                <tr key={rev._id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#18181B]">{rev.user?.name || 'Guest'}</p>
                    <p className="text-xs text-zinc-500">
                      {rev.food?.name || 'Menu Item'} · {formatDateTime(rev.createdAt)}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 font-mono">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#FACC15] text-[#FACC15]" />
                      {rev.rating}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 max-w-md text-zinc-600">{rev.comment}</td>
                  <td className="px-5 py-3.5 text-xs font-semibold">
                    {rev.isApproved ? (
                      <span className="text-emerald-700">Published</span>
                    ) : (
                      <span className="text-zinc-500">Hidden</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleModerate(rev)}
                      className="p-1.5 text-zinc-500 hover:text-[#18181B] cursor-pointer"
                      title={rev.isApproved ? 'Hide Review' : 'Approve Review'}
                    >
                      {rev.isApproved ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rev._id)}
                      className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                      title="Delete Review"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
