'use client';

import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  onRatingChange?: (rating: number) => void;
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
}

export default function StarRating({ 
  rating, 
  onRatingChange, 
  readonly = false,
  size = 'md',
  showValue = false
}: StarRatingProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  };

  const handleClick = (value: number) => {
    if (!readonly && onRatingChange) {
      onRatingChange(value);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => handleClick(value)}
          disabled={readonly}
          className={`transition ${!readonly ? 'cursor-pointer hover:scale-110' : 'cursor-default'}`}
          aria-label={`Rate ${value} stars`}
        >
          <Star
            className={`${sizeClasses[size]} ${
              value <= rating
                ? 'fill-yellow-400 text-yellow-400'
                : 'fill-none text-slate-400'
            }`}
          />
        </button>
      ))}
      {showValue && (
        <span className="ml-2 text-sm text-slate-400">
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
}
