'use client';

import { useState } from 'react';
import { ThumbsUp, Edit2, Trash2, MoreVertical } from 'lucide-react';
import Image from 'next/image';
import StarRating from './StarRating';
import supabase from '@/lib/supabaseClient';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';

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

interface ReviewCardProps {
  review: Review;
  onEdit?: (review: Review) => void;
  onDelete?: (reviewId: string) => void;
  onLikeToggle?: () => void;
}

export default function ReviewCard({ review, onEdit, onDelete, onLikeToggle }: ReviewCardProps) {
  const { user } = useAuthStore();
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(review.helpful_count);
  const [showMenu, setShowMenu] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isOwnReview = user?.id === review.users.id;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  const handleLike = async () => {
    if (!user) {
      toast.error('Please login to like reviews');
      return;
    }

    setIsLoading(true);
    try {
      if (isLiked) {
        // Unlike
        const { error } = await supabase
          .from('review_likes')
          .delete()
          .eq('review_id', review.id)
          .eq('user_id', user.id);

        if (error) throw error;

        setIsLiked(false);
        setLikeCount(prev => prev - 1);
        
        // Update review helpful_count
        await supabase
          .from('reviews')
          .update({ helpful_count: likeCount - 1 })
          .eq('id', review.id);

      } else {
        // Like
        const { error } = await supabase
          .from('review_likes')
          .insert({ review_id: review.id, user_id: user.id });

        if (error) throw error;

        setIsLiked(true);
        setLikeCount(prev => prev + 1);
        
        // Update review helpful_count
        await supabase
          .from('reviews')
          .update({ helpful_count: likeCount + 1 })
          .eq('id', review.id);
      }

      if (onLikeToggle) onLikeToggle();
    } catch (error: any) {
      console.error('Error toggling like:', error);
      toast.error('Failed to update like');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this review?')) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('reviews')
        .delete()
        .eq('id', review.id);

      if (error) throw error;

      toast.success('Review deleted successfully');
      if (onDelete) onDelete(review.id);
    } catch (error: any) {
      console.error('Error deleting review:', error);
      toast.error('Failed to delete review');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-md rounded-xl p-6 border border-slate-700/50">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-4">
          {/* User Avatar */}
          <div className="relative w-12 h-12 rounded-full overflow-hidden bg-slate-700 flex-shrink-0">
            {review.users.avatar_url ? (
              <Image
                src={review.users.avatar_url}
                alt={review.users.name}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 font-semibold text-lg">
                {review.users.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          {/* User Info & Rating */}
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-white font-semibold">{review.users.name}</h4>
              {review.is_verified && (
                <span className="px-2 py-0.5 bg-blue-600/20 text-blue-400 text-xs rounded">
                  Verified
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-1">
              <StarRating rating={review.rating} readonly size="sm" />
              <span className="text-sm text-slate-400">
                {formatDate(review.created_at)}
              </span>
            </div>
          </div>
        </div>

        {/* Actions Menu */}
        {isOwnReview && (
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 hover:bg-slate-700 rounded-lg transition"
              aria-label="Review actions"
            >
              <MoreVertical className="w-5 h-5 text-slate-400" />
            </button>

            {showMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-slate-700 rounded-lg shadow-xl border border-slate-600 z-10">
                <button
                  onClick={() => {
                    if (onEdit) onEdit(review);
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-600 transition text-white"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit Review
                </button>
                <button
                  onClick={() => {
                    handleDelete();
                    setShowMenu(false);
                  }}
                  disabled={isLoading}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-600 transition text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Review
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Review Comment */}
      {review.comment && (
        <p className="text-slate-300 mb-4 leading-relaxed">
          {review.comment}
        </p>
      )}

      {/* Helpful Button */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleLike}
          disabled={isLoading || !user}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
            isLiked
              ? 'bg-blue-600/20 text-blue-400'
              : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
          }`}
        >
          <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          <span className="text-sm">Helpful ({likeCount})</span>
        </button>
      </div>
    </div>
  );
}
