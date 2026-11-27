import { Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore.js';
import { useToastStore } from '../../store/useOrderStore.js';
import { formatCurrency } from '../../utils/formatters.js';
import SafeImage from '../common/SafeImage.jsx';

export default function FoodCard({ food }) {
  const addItem = useCartStore((s) => s.addItem);
  const addToast = useToastStore((s) => s.addToast);

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!food.availability) return;
    addItem(food, 1);
    addToast(`Added ${food.name} to cart`);
  };

  const categoryName =
    typeof food.category === 'object' ? food.category?.name : 'Signature Dish';

  return (
    <article className="group flex flex-col bg-white border border-zinc-200/90 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/menu/${food._id}`} className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100 block">
        <SafeImage
          src={food.image}
          alt={food.name}
          fallbackTitle={food.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {!food.availability && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <span className="text-xs font-semibold tracking-wide text-white bg-[#18181B]/90 px-3 py-1 rounded">
              Sold Out Today
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-col flex-1 p-5 gap-3">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
          <span className="truncate">
            {categoryName} <span aria-hidden="true">·</span> {food.prepTimeMinutes || 15} min
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-zinc-700 shrink-0">
            <Star className="w-3.5 h-3.5 fill-[#FACC15] text-[#FACC15]" />
            {Number(food.rating || 4.8).toFixed(1)}
          </span>
        </div>

        <Link to={`/menu/${food._id}`} className="block">
          <h3 className="text-base font-semibold text-[#18181B] leading-snug group-hover:text-[#EA580C] transition-colors line-clamp-1">
            {food.name}
          </h3>
          <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed line-clamp-2">
            {food.description}
          </p>
        </Link>

        <div className="mt-auto pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
          <span className="text-base font-semibold font-mono tabular-nums text-[#18181B]">
            {formatCurrency(food.price)}
          </span>

          <button
            type="button"
            disabled={!food.availability}
            onClick={handleAddToCart}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] disabled:bg-zinc-200 disabled:text-zinc-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            Add to Cart
          </button>
        </div>
      </div>
    </article>
  );
}
