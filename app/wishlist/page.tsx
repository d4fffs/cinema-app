'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Trash2, Film as FilmIcon, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import WishlistButton from '@/components/WishlistButton';
import supabase from '@/lib/supabaseClient';
import { useAuthStore } from '@/lib/store';
import { formatCurrency } from '@/utils/formatCurrency';
import toast from 'react-hot-toast';

interface WishlistItem {
  id: string;
  created_at: string;
  films: {
    id: string;
    title: string;
    description: string | null;
    image_url: string | null;
    price: number;
    duration: number;
    rating: string | null;
    average_rating: number;
    total_reviews: number;
    status: string;
    release_date: string;
    categories: {
      name: string;
    } | null;
  };
}

export default function WishlistPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuthStore();
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      toast.error('Please login to view wishlist');
      router.push('/login');
      return;
    }

    fetchWishlist();

    // Setup realtime subscription
    const subscription = supabase
      .channel('wishlist_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'wishlists',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          fetchWishlist();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [user, authLoading]);

  const fetchWishlist = async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('wishlists')
        .select(`
          id,
          created_at,
          films (
            id,
            title,
            description,
            image_url,
            price,
            duration,
            rating,
            average_rating,
            total_reviews,
            status,
            release_date,
            categories (name)
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setWishlistItems(data || []);
    } catch (error) {
      console.error('Error fetching wishlist:', error);
      toast.error('Failed to load wishlist');
    } finally {
      setIsLoading(false);
    }
  };

  const removeFromWishlist = async (wishlistId: string) => {
    try {
      const { error } = await supabase
        .from('wishlists')
        .delete()
        .eq('id', wishlistId);

      if (error) throw error;

      setWishlistItems(prev => prev.filter(item => item.id !== wishlistId));
      toast.success('Removed from wishlist');
    } catch (error) {
      console.error('Error removing from wishlist:', error);
      toast.error('Failed to remove from wishlist');
    }
  };

  const handleFilmClick = (filmId: string) => {
    router.push(`/film/${filmId}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
        <Navbar />
        <div className="pt-32 pb-16 px-4">
          <div className="max-w-7xl mx-auto">
            {/* Skeleton Header */}
            <div className="mb-8">
              <div className="h-8 w-32 bg-slate-700/50 rounded animate-pulse mb-4"></div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-slate-700/50 rounded-full animate-pulse"></div>
                <div className="h-10 w-64 bg-slate-700/50 rounded animate-pulse"></div>
              </div>
              <div className="h-6 w-48 bg-slate-700/50 rounded animate-pulse"></div>
            </div>

            {/* Skeleton Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-slate-800/50 rounded-xl overflow-hidden border border-slate-700/50">
                  <div className="aspect-[16/9] bg-slate-700/50 animate-pulse"></div>
                  <div className="p-4 space-y-3">
                    <div className="h-6 bg-slate-700/50 rounded animate-pulse"></div>
                    <div className="h-4 bg-slate-700/50 rounded animate-pulse w-3/4"></div>
                    <div className="flex justify-between">
                      <div className="h-6 w-24 bg-slate-700/50 rounded animate-pulse"></div>
                      <div className="h-6 w-16 bg-slate-700/50 rounded animate-pulse"></div>
                    </div>
                  </div>
                  <div className="px-4 pb-4">
                    <div className="h-10 bg-slate-700/50 rounded animate-pulse"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <Navbar />

      <div className="pt-32 pb-16 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Back Button */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>

          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <Heart className="w-8 h-8 text-red-500 fill-red-500" />
              <h1 className="text-4xl font-bold text-white">My Wishlist</h1>
            </div>
            <p className="text-slate-400">
              {wishlistItems.length} {wishlistItems.length === 1 ? 'movie' : 'movies'} in your wishlist
            </p>
          </div>

          {/* Wishlist Grid */}
          {wishlistItems.length === 0 ? (
            <div className="bg-slate-800/40 rounded-2xl p-16 text-center border border-slate-700/50">
              <div className="w-24 h-24 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Heart className="w-12 h-12 text-slate-500" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-2">Your wishlist is empty</h3>
              <p className="text-slate-400 mb-6">
                Add movies to your wishlist to keep track of films you want to watch
              </p>
              <button
                onClick={() => router.push('/')}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
              >
                Browse Movies
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistItems.map((item) => (
                <div
                  key={item.id}
                  className="group bg-slate-800/50 backdrop-blur-md rounded-xl overflow-hidden border border-slate-700/50 hover:border-blue-500/50 transition-all"
                >
                  <div
                    onClick={() => handleFilmClick(item.films.id)}
                    className="cursor-pointer"
                  >
                    {/* Film Image */}
                    <div className="relative aspect-[16/9] overflow-hidden bg-slate-900">
                      {item.films.image_url ? (
                        <Image
                          src={item.films.image_url}
                          alt={item.films.title}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FilmIcon className="w-16 h-16 text-slate-600" />
                        </div>
                      )}

                      {/* Rating Badge */}
                      {item.films.rating && (
                        <div className="absolute top-3 left-3 px-2 py-1 bg-purple-600/90 backdrop-blur-sm rounded text-xs font-semibold text-white">
                          {item.films.rating}
                        </div>
                      )}

                      {/* Status Badge */}
                      {item.films.status === 'upcoming' && (
                        <div className="absolute top-3 right-3 px-3 py-1 bg-blue-600/90 backdrop-blur-sm rounded text-xs font-semibold text-white">
                          Upcoming
                        </div>
                      )}

                      {/* Wishlist Button */}
                      <div className="absolute bottom-3 right-3">
                        <WishlistButton filmId={item.films.id} size="sm" />
                      </div>
                    </div>

                    {/* Film Info */}
                    <div className="p-4">
                      <h3 className="text-lg font-bold text-white mb-2 line-clamp-1 group-hover:text-blue-400 transition">
                        {item.films.title}
                      </h3>
                      
                      {item.films.description && (
                        <p className="text-sm text-slate-400 mb-3 line-clamp-2">
                          {item.films.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between">
                        <div>
                          {item.films.categories && (
                            <span className="text-xs text-slate-500">
                              {item.films.categories.name}
                            </span>
                          )}
                          <div className="text-lg font-bold text-white">
                            {formatCurrency(item.films.price)}
                          </div>
                        </div>

                        {item.films.average_rating > 0 && (
                          <div className="flex items-center gap-1 text-yellow-400">
                            <Heart className="w-4 h-4 fill-current" />
                            <span className="text-sm font-semibold">
                              {item.films.average_rating.toFixed(1)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Remove Button */}
                  <div className="px-4 pb-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromWishlist(item.id);
                      }}
                      className="w-full py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 font-semibold rounded-lg transition flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
