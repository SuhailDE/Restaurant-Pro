import { UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';

export default function SafeImage({ src, alt, className = '', fallbackTitle = '' }) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-100 to-stone-200 text-zinc-500 p-4 ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || 'Dish image'}
      >
        <UtensilsCrossed className="w-7 h-7 text-[#EA580C]/70 mb-1.5" />
        {fallbackTitle ? (
          <span className="text-xs font-medium text-zinc-600 text-center line-clamp-1">
            {fallbackTitle}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      loading="lazy"
    />
  );
}
