'use client';

import { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import supabase from '@/lib/supabaseClient';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';

interface WishlistButtonProps {
  filmId: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function WishlistButton({ filmId, size = 'md', showLabel = false }: WishlistButtonProps) {
  const { user } = useAuthStore();
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const sizeClasses = {
    sm: 'p-2',
    md: 'p-3',
    lg: 'p-4'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  useEffect(() => {
    if (user) {
      checkWishlistStatus();
    }
  }, [user, filmId]);

  const checkWishlistStatus = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('wishlists')
        .select('id')
        .eq('user_id', user.id)
        .eq('film_id', filmId)
        .single();

      if (data && !error) {
        setIsInWishlist(true);
      } else {
        setIsInWishlist(false);
      }
    } catch (error) {
      setIsInWishlist(false);
    }
  };

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.error('Please login to add to wishlist');
      return;
    }

    setIsLoading(true);

    try {
      if (isInWishlist) {
        // Remove from wishlist
        const { error } = await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('film_id', filmId);

        if (error) throw error;

        setIsInWishlist(false);
        toast.success('Removed from wishlist');
      } else {
        // Add to wishlist
        const { error } = await supabase
          .from('wishlists')
          .insert({
            user_id: user.id,
            film_id: filmId
          });

        if (error) throw error;

        setIsInWishlist(true);
        toast.success('Added to wishlist!');
      }
    } catch (error: any) {
      console.error('Error toggling wishlist:', error);
      toast.error('Failed to update wishlist');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={toggleWishlist}
      disabled={isLoading || !user}
      className={`${sizeClasses[size]} ${
        isInWishlist
          ? 'bg-red-600 hover:bg-red-700'
          : 'bg-slate-800/80 hover:bg-slate-700'
      } backdrop-blur-sm rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 ${
        showLabel ? 'px-4' : ''
      }`}
      aria-label={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Heart
        className={`${iconSizes[size]} ${
          isInWishlist ? 'fill-white text-white' : 'text-white'
        } transition-all`}
      />
      {showLabel && (
        <span className="text-sm font-semibold text-white">
          {isInWishlist ? 'In Wishlist' : 'Add to Wishlist'}
        </span>
      )}
    </button>
  );
}
