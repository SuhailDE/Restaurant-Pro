import { Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FoodCard from '../../components/food/FoodCard.jsx';
import { useFoodStore } from '../../store/useFoodStore.js';

const PRICE_RANGES = [
  { id: 'all', label: 'All Prices', min: '', max: '' },
  { id: 'under15', label: 'Under $15', min: '', max: '15' },
  { id: '15to22', label: '$15 – $22', min: '15', max: '22' },
  { id: 'over22', label: '$22+', min: '22', max: '' },
];

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { foods, categories, pagination, isLoading, fetchFoods, fetchCategories } = useFoodStore();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [priceRange, setPriceRange] = useState('all');
  const [sort, setSort] = useState('popular');
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    const range = PRICE_RANGES.find((r) => r.id === priceRange) || PRICE_RANGES[0];
    const timer = setTimeout(() => {
      fetchFoods({
        search: search.trim(),
        category: selectedCategory,
        minPrice: range.min,
        maxPrice: range.max,
        sort,
        page,
        limit: 12,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [search, selectedCategory, priceRange, sort, page, fetchFoods]);

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    setPage(1);
    if (catId === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', catId);
    }
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#18181B]">
            Full Menu
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600">
            Search wood-fired dishes, filter by category or price, and order fresh from the kitchen.
          </p>
        </div>
        <p className="text-xs font-mono tabular-nums text-zinc-500">
          {pagination.total} dishes available
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="py-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search dishes, ingredients..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="md:col-span-4 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-zinc-400 shrink-0 hidden sm:block" />
            <select
              value={priceRange}
              onChange={(e) => {
                setPriceRange(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by price"
              className="w-full px-3 py-2.5 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#EA580C]"
            >
              {PRICE_RANGES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort dishes"
              className="w-full px-3 py-2.5 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#EA580C]"
            >
              <option value="popular">Sort: Most Popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Sort: Highest Rated</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Controls */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#18181B] text-white'
                : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-300'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => handleCategoryChange(cat._id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat._id
                  ? 'bg-[#18181B] text-white'
                  : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white border border-zinc-200 rounded-xl h-96 animate-pulse" />
          ))}
        </div>
      ) : foods.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
          <p className="text-base font-semibold text-[#18181B]">No dishes matched your filters</p>
          <p className="text-sm text-zinc-500 mt-1">
            Try clearing your search term or switching price ranges.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setPriceRange('all');
              handleCategoryChange('all');
            }}
            className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {foods.map((food) => (
              <FoodCard key={food._id} food={food} />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-200 bg-white text-[#18181B] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="px-3 text-xs font-mono tabular-nums text-zinc-600">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-200 bg-white text-[#18181B] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
