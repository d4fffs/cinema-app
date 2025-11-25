'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Star, MessageSquare, Plus } from 'lucide-react';
import Navbar from '@/components/Navbar';
import ReviewCard from '@/components/ReviewCard';
import ReviewForm from '@/components/ReviewForm';
import StarRating from '@/components/StarRating';
import supabase from '@/lib/supabaseClient';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';

interface Film {
  id: string;
  title: string;
  image_url: string | null;
  average_rating: number;
  total_reviews: number;
}

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
  helpful_count: number;
  is_verified: boolean;
  users: {
    id: string;
    name: string;
    avatar_url: string | null;
  };
}

type SortOption = 'newest' | 'highest' | 'lowest' | 'helpful';

export default function ReviewsPage() {
  const router = useRouter();
  const params = useParams();
  const filmId = params?.id as string;
  const { user } = useAuthStore();

  const [film, setFilm] = useState<Film | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  useEffect(() => {
    if (filmId) {
      fetchFilm();
      fetchReviews();
      if (user) {
        fetchUserReview();
      }
    }
  }, [filmId, user]);

  useEffect(() => {
    sortReviews();
  }, [sortBy]);

  const fetchFilm = async () => {
    try {
      const { data, error } = await supabase
        .from('films')
        .select('id, title, image_url, average_rating, total_reviews')
        .eq('id', filmId)
        .single();

      if (error) throw error;
      setFilm(data);
    } catch (error) {
      console.error('Error fetching film:', error);
      toast.error('Failed to load film details');
    }
  };

  const fetchReviews = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          users (id, name, avatar_url)
        `)
        .eq('film_id', filmId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews(data || []);
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('Failed to load reviews');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUserReview = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          users (id, name, avatar_url)
        `)
        .eq('film_id', filmId)
        .eq('user_id', user.id)
        .single();

      if (data && !error) {
        setUserReview(data);
      }
    } catch (error) {
      // User hasn't reviewed yet, that's fine
    }
  };

  const sortReviews = () => {
    let sorted = [...reviews];

    switch (sortBy) {
      case 'newest':
        sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'highest':
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      case 'lowest':
        sorted.sort((a, b) => a.rating - b.rating);
        break;
      case 'helpful':
        sorted.sort((a, b) => b.helpful_count - a.helpful_count);
        break;
    }

    setReviews(sorted);
  };

  const handleReviewSuccess = () => {
    fetchReviews();
    fetchUserReview();
    fetchFilm();
  };

  const handleDeleteReview = (reviewId: string) => {
    setReviews(prev => prev.filter(r => r.id !== reviewId));
    if (userReview?.id === reviewId) {
      setUserReview(null);
    }
    fetchFilm();
  };

  const getRatingDistribution = () => {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(review => {
      distribution[review.rating as keyof typeof distribution]++;
    });
    return distribution;
  };

  const distribution = getRatingDistribution();

  if (!film || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
        <Navbar />
        <div className="pt-32 pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            {/* Skeleton Back Button */}
            <div className="h-8 w-32 bg-slate-700/50 rounded animate-pulse mb-6"></div>

            {/* Skeleton Rating Section */}
            <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50 mb-8">
              <div className="h-10 w-3/4 bg-slate-700/50 rounded animate-pulse mb-6"></div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-slate-700/50 rounded-full animate-pulse"></div>
                  <div>
                    <div className="h-12 w-20 bg-slate-700/50 rounded animate-pulse mb-2"></div>
                    <div className="h-6 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                  </div>
                </div>
                <div className="flex-1 space-y-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="h-2 w-8 bg-slate-700/50 rounded animate-pulse"></div>
                      <div className="flex-1 h-2 bg-slate-700/50 rounded animate-pulse"></div>
                      <div className="h-2 w-8 bg-slate-700/50 rounded animate-pulse"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Skeleton Write Review Button */}
            <div className="h-14 bg-slate-700/50 rounded-xl animate-pulse mb-8"></div>

            {/* Skeleton Sort */}
            <div className="flex justify-between items-center mb-6">
              <div className="h-8 w-48 bg-slate-700/50 rounded animate-pulse"></div>
              <div className="h-10 w-40 bg-slate-700/50 rounded animate-pulse"></div>
            </div>

            {/* Skeleton Reviews */}
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-12 h-12 bg-slate-700/50 rounded-full animate-pulse"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-6 w-48 bg-slate-700/50 rounded animate-pulse"></div>
                      <div className="h-4 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-slate-700/50 rounded animate-pulse"></div>
                    <div className="h-4 bg-slate-700/50 rounded animate-pulse"></div>
                    <div className="h-4 w-3/4 bg-slate-700/50 rounded animate-pulse"></div>
                  </div>
                  <div className="h-10 w-32 bg-slate-700/50 rounded mt-4 animate-pulse"></div>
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
        <div className="max-w-4xl mx-auto">
          {/* Back Button */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>

          {/* Film Title & Average Rating */}
          <div className="bg-slate-800/50 backdrop-blur-md rounded-2xl p-6 border border-slate-700/50 mb-8">
            <h1 className="text-3xl font-bold text-white mb-4">{film.title}</h1>
            
            <div className="flex items-center gap-6 flex-wrap">
              <div className="flex items-center gap-3">
                <Star className="w-8 h-8 fill-yellow-400 text-yellow-400" />
                <div>
                  <div className="text-3xl font-bold text-white">
                    {film.average_rating.toFixed(1)}
                  </div>
                  <div className="text-sm text-slate-400">
                    {film.total_reviews} {film.total_reviews === 1 ? 'review' : 'reviews'}
                  </div>
                </div>
              </div>

              {/* Rating Distribution */}
              <div className="flex-1 space-y-2">
                {[5, 4, 3, 2, 1].map(rating => (
                  <div key={rating} className="flex items-center gap-2">
                    <span className="text-sm text-slate-400 w-8">{rating}★</span>
                    <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-yellow-400 transition-all"
                        style={{
                          width: `${reviews.length > 0 ? (distribution[rating as keyof typeof distribution] / reviews.length) * 100 : 0}%`
                        }}
                      />
                    </div>
                    <span className="text-sm text-slate-400 w-8">
                      {distribution[rating as keyof typeof distribution]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Write Review Button */}
          {user && !userReview && (
            <button
              onClick={() => setShowReviewForm(true)}
              className="w-full mb-8 px-6 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Write a Review
            </button>
          )}

          {/* User's Review (if exists) */}
          {userReview && (
            <div className="mb-8">
              <h3 className="text-xl font-bold text-white mb-4">Your Review</h3>
              <ReviewCard
                review={userReview}
                onEdit={(review) => setShowReviewForm(true)}
                onDelete={handleDeleteReview}
              />
            </div>
          )}

          {/* Sort Options */}
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">
              All Reviews ({reviews.length})
            </h3>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="newest">Newest First</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
              <option value="helpful">Most Helpful</option>
            </select>
          </div>

          {/* Reviews List */}
          {isLoading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            </div>
          ) : reviews.length === 0 ? (
            <div className="bg-slate-800/40 rounded-2xl p-12 text-center border border-slate-700/50">
              <MessageSquare className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No reviews yet</h3>
              <p className="text-slate-400">Be the first to review this movie!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map(review => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  onEdit={(review) => setShowReviewForm(true)}
                  onDelete={handleDeleteReview}
                  onLikeToggle={fetchReviews}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Review Form Modal */}
      {showReviewForm && (
        <ReviewForm
          filmId={filmId}
          filmTitle={film.title}
          existingReview={userReview}
          onClose={() => setShowReviewForm(false)}
          onSuccess={handleReviewSuccess}
        />
      )}
    </div>
  );
}
