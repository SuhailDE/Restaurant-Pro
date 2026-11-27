import { ArrowRight, CalendarCheck, Clock, Flame, MapPin, Star, Tag, Utensils } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SafeImage from '../../components/common/SafeImage.jsx';
import FoodCard from '../../components/food/FoodCard.jsx';
import api from '../../services/api.js';
import { useToastStore } from '../../store/useOrderStore.js';

const HERO_IMAGE = '/src/assets/images/hero_restaurant_dining_1795780402296.jpg';

export default function HomePage() {
  const [featuredFoods, setFeaturedFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [foodsRes, catsRes, revsRes] = await Promise.all([
          api.get('/foods', { params: { featured: 'true', limit: 6 } }),
          api.get('/categories'),
          api.get('/reviews', { params: { limit: 3 } }),
        ]);
        if (!active) return;
        setFeaturedFoods(foodsRes.data.foods || []);
        setCategories(catsRes.data.categories || []);
        setReviews(revsRes.data.reviews || []);
      } catch {
        // Handled cleanly with empty states
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleCopyPromo = (code) => {
    navigator.clipboard?.writeText(code);
    addToast(`Promo code ${code} copied to clipboard`);
  };

  return (
    <div>
      {/* 1. Storefront Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 lg:pt-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wide text-[#EA580C] mb-3">
              San Francisco Wood-Fired Kitchen <span aria-hidden="true">·</span> Est. 2019
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#18181B] leading-[1.12] tracking-tight text-balance">
              Seasonal hearth cooking, delivered hot or plated tableside.
            </h1>
            <p className="mt-5 text-base text-zinc-600 leading-relaxed max-w-xl">
              From 72-hour sourdough Neapolitan pies and dry-aged Wagyu burgers to handmade bronze-die pasta—every plate leaves our open oak hearth to order.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] transition-colors whitespace-nowrap"
              >
                Explore Menu
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/reservations"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg border border-zinc-300 bg-white text-[#18181B] hover:bg-zinc-50 transition-colors whitespace-nowrap"
              >
                <CalendarCheck className="w-4 h-4 text-[#EA580C]" />
                Reserve a Table
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative rounded-2xl overflow-hidden bg-zinc-900 aspect-[16/10] lg:h-full lg:min-h-[420px]">
              <SafeImage
                src={HERO_IMAGE}
                alt="RestaurantPro open wood-fired kitchen and dining room"
                fallbackTitle="RestaurantPro Dining Room"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 text-white">
                <div>
                  <p className="text-xs text-zinc-300">Open Tonight</p>
                  <p className="text-sm font-semibold">420 Ember Oak Blvd, San Francisco</p>
                </div>
                <p className="text-xs font-mono tabular-nums bg-black/55 backdrop-blur-xs px-3 py-1.5 rounded-md border border-white/15">
                  Tue–Sun · 11:30 AM – 10:30 PM
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-Column Highlights Strip */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-b border-zinc-200 py-6">
          <div className="flex items-start gap-3">
            <Flame className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#18181B]">850°F Oak Hearth</p>
              <p className="text-xs text-zinc-500 mt-0.5">Naturally fermented 72-hour sourdough baked fresh.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Utensils className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#18181B]">22 Chef-Crafted Dishes</p>
              <p className="text-xs text-zinc-500 mt-0.5">Locally sourced Pacific seafood and heritage beef.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#18181B]">Live Kitchen Sync</p>
              <p className="text-xs text-zinc-500 mt-0.5">Real-time ticket tracking from pass to doorstep.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#18181B]">Free Delivery $45+</p>
              <p className="text-xs text-zinc-500 mt-0.5">Insulated thermal courier across San Francisco.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Categories & Featured Dishes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#18181B]">
              Signature Plates &amp; Categories
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              Our most-requested dishes from the hearth, pasta bench, and coastal grill.
            </p>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C] whitespace-nowrap"
          >
            View Full Menu
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Category Quick Links */}
        {categories.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-10">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/menu?category=${cat._id}`}
                className="group bg-white border border-zinc-200 rounded-xl p-3 hover:border-[#EA580C] transition-colors flex flex-col gap-2.5"
              >
                <div className="aspect-[4/3] rounded-lg overflow-hidden bg-stone-100">
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    fallbackTitle={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#18181B] group-hover:text-[#EA580C] truncate">
                    {cat.name}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-zinc-500">
                    {cat.foodCount || 0} dishes
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Featured 3-Column Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white border border-zinc-200 rounded-xl h-96 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredFoods.map((food) => (
              <FoodCard key={food._id} food={food} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Special Offers & Testimonials */}
      <section className="bg-white border-t border-zinc-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          {/* Special Offers Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#18181B] text-white rounded-2xl p-8 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold text-[#FACC15]">First Online Order</p>
                <h3 className="font-display text-2xl font-bold mt-2">
                  Save 15% on orders over $25
                </h3>
                <p className="text-sm text-zinc-300 mt-2 max-w-md">
                  Apply code <strong className="font-mono text-white">WELCOME15</strong> inside your cart drawer before checkout. Valid for delivery and pickup.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleCopyPromo('WELCOME15')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] transition-colors cursor-pointer"
                >
                  <Tag className="w-3.5 h-3.5" />
                  Copy WELCOME15
                </button>
                <Link
                  to="/menu"
                  className="text-xs font-semibold text-zinc-300 hover:text-white underline underline-offset-4"
                >
                  Order Now
                </Link>
              </div>
            </div>

            <div className="bg-[#FAFAF9] border border-zinc-200 rounded-2xl p-8 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold text-[#EA580C]">Private Dining &amp; Evenings</p>
                <h3 className="font-display text-2xl font-bold text-[#18181B] mt-2">
                  Book tableside dining for 2 to 10 guests
                </h3>
                <p className="text-sm text-zinc-600 mt-2 max-w-md">
                  Real-time table availability across our Window Alcove, Hearth Counter, Patio Pergola, and Private Oak Room.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/reservations"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#18181B] text-white hover:bg-zinc-800 transition-colors"
                >
                  Check Table Availability
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <span className="text-xs font-mono tabular-nums text-zinc-500">
                  Instant confirmation tracking
                </span>
              </div>
            </div>
          </div>

          {/* Customer Testimonials */}
          {reviews.length > 0 && (
            <div>
              <div className="mb-6">
                <h2 className="font-display text-2xl font-bold text-[#18181B]">
                  From Our Guests
                </h2>
                <p className="text-sm text-zinc-600 mt-1">
                  Verified diner reviews from completed orders.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {reviews.map((rev) => (
                  <blockquote
                    key={rev._id}
                    className="bg-[#FAFAF9] border border-zinc-200 rounded-xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-1 mb-3">
                        {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-[#FACC15] text-[#FACC15]" />
                        ))}
                      </div>
                      <p className="text-sm text-zinc-700 leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>
                    <footer className="pt-3 border-t border-zinc-200 text-xs text-zinc-500">
                      <span className="font-semibold text-[#18181B]">
                        {rev.user?.name || 'Verified Diner'}
                      </span>{' '}
                      <span aria-hidden="true">·</span>{' '}
                      <span>{rev.food?.name || 'Menu Item'}</span>
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
