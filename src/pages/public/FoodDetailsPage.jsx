import { ArrowLeft, Clock, Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SafeImage from '../../components/common/SafeImage.jsx';
import api, { extractErrorMessage } from '../../services/api.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useCartStore } from '../../store/useCartStore.js';
import { useToastStore } from '../../store/useOrderStore.js';
import { formatCurrency, formatDateTime } from '../../utils/formatters.js';

export default function FoodDetailsPage() {
  const { id } = useParams();
  const user = useAuthStore((s) => s.user);
  const { addItem, openDrawer } = useCartStore();
  const addToast = useToastStore((s) => s.addToast);

  const [food, setFood] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/foods/${id}`);
        if (!active) return;
        setFood(data.food);
        setReviews(data.reviews || []);
      } catch {
        if (active) setFood(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const handleAdd = () => {
    if (!food || !food.availability) return;
    addItem(food, quantity);
    addToast(`Added ${quantity} × ${food.name} to cart`);
    openDrawer();
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        food: food._id,
        rating: Number(rating),
        comment: comment.trim(),
      });
      setReviews((prev) => [data.review, ...prev]);
      setComment('');
      addToast('Review published');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not submit review'), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] bg-zinc-200 rounded-2xl animate-pulse" />
          <div className="lg:col-span-5 h-96 bg-zinc-200 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!food) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#18181B]">Dish not found</h1>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#EA580C] text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/menu"
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-[#18181B] mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Full Menu
      </Link>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-stone-100 border border-zinc-200">
            <SafeImage
              src={food.image}
              alt={food.name}
              fallbackTitle={food.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <div>
            <p className="text-xs font-medium text-zinc-500">
              {food.category?.name || 'Kitchen Menu'} <span aria-hidden="true">·</span>{' '}
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {food.prepTimeMinutes || 15} min prep
              </span>
            </p>
            <h1 className="font-display text-3xl font-bold text-[#18181B] mt-2 leading-tight">
              {food.name}
            </h1>
            <div className="flex items-center justify-between mt-4">
              <span className="text-2xl font-bold font-mono tabular-nums text-[#18181B]">
                {formatCurrency(food.price)}
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-mono tabular-nums text-zinc-700">
                <Star className="w-4 h-4 fill-[#FACC15] text-[#FACC15]" />
                {Number(food.rating || 4.8).toFixed(1)} ({reviews.length} reviews)
              </span>
            </div>
          </div>

          <p className="text-sm text-zinc-600 leading-relaxed">{food.description}</p>

          {Array.isArray(food.ingredients) && food.ingredients.length > 0 && (
            <div className="pt-4 border-t border-zinc-100">
              <h2 className="text-xs font-semibold text-[#18181B] font-sans mb-2">
                Key Ingredients
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                {food.ingredients.join(' · ')}
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-zinc-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#18181B]">Quantity</span>
              <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-[#FAFAF9]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-zinc-600 hover:text-[#18181B] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-mono tabular-nums font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  className="p-2.5 text-zinc-600 hover:text-[#18181B] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={!food.availability}
              onClick={handleAdd}
              className="w-full py-3.5 px-6 rounded-lg bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] disabled:bg-zinc-200 disabled:text-zinc-500 transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <ShoppingBag className="w-4 h-4" />
              {food.availability
                ? `Add to Cart · ${formatCurrency(food.price * quantity)}`
                : 'Currently Unavailable'}
            </button>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-16 pt-12 border-t border-zinc-200 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <h2 className="font-display text-2xl font-bold text-[#18181B]">Guest Reviews</h2>
          <p className="text-sm text-zinc-600 mt-1">
            Share feedback from your dining or delivery experience.
          </p>

          {user ? (
            <form onSubmit={handleReviewSubmit} className="mt-6 bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                  Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 cursor-pointer"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= rating ? 'fill-[#FACC15] text-[#FACC15]' : 'text-zinc-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                  Your Review
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How were the flavors, portion size, and temperature?"
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#18181B] text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {submittingReview ? 'Submitting...' : 'Post Review'}
              </button>
            </form>
          ) : (
            <div className="mt-6 bg-white border border-zinc-200 rounded-xl p-5">
              <p className="text-sm text-zinc-600">
                Sign in to leave a verified review for {food.name}.
              </p>
              <Link
                to="/login"
                className="inline-block mt-3 text-xs font-semibold text-[#EA580C] hover:underline"
              >
                Sign in now
              </Link>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500">
              No reviews yet for this dish. Be the first guest to review it.
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#18181B]">
                    {rev.user?.name || 'Guest'}
                  </span>
                  <span className="text-xs font-mono text-zinc-400">
                    {formatDateTime(rev.createdAt)}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-1.5 mb-2.5">
                  {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-[#FACC15] text-[#FACC15]" />
                  ))}
                </div>
                <p className="text-sm text-zinc-600 leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
