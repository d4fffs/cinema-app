'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import StarRating from './StarRating';
import supabase from '@/lib/supabaseClient';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';

interface ReviewFormProps {
  filmId: string;
  filmTitle: string;
  existingReview?: {
    id: string;
    rating: number;
    comment: string | null;
  } | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ReviewForm({ 
  filmId, 
  filmTitle, 
  existingReview, 
  onClose, 
  onSuccess 
}: ReviewFormProps) {
  const { user } = useAuthStore();
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [comment, setComment] = useState(existingReview?.comment || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error('Please login to submit a review');
      return;
    }

    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    setIsSubmitting(true);

    try {
      if (existingReview) {
        // Update existing review
        const { error } = await supabase
          .from('reviews')
          .update({
            rating,
            comment: comment.trim() || null,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingReview.id);

        if (error) throw error;
        toast.success('Review updated successfully!');
      } else {
        // Create new review
        const { error } = await supabase
          .from('reviews')
          .insert({
            user_id: user.id,
            film_id: filmId,
            rating,
            comment: comment.trim() || null
          });

        if (error) {
          console.error('Insert review error:', error);
          
          if (error.code === '23505') {
            toast.error('You have already reviewed this film');
          } else if (error.code === '42501') {
            toast.error('Permission denied. Please make sure you are logged in.');
          } else if (error.code === '42P01') {
            toast.error('Reviews table not found. Please run database migration.');
          } else if (error.message) {
            toast.error(`Error: ${error.message}`);
          } else {
            throw error;
          }
          setIsSubmitting(false);
          return;
        }

        toast.success('Review submitted successfully!');
      }

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error submitting review:', error);
      
      // Better error messages
      if (error?.message) {
        toast.error(`Failed: ${error.message}`);
      } else if (error?.code) {
        toast.error(`Error code: ${error.code}`);
      } else {
        toast.error('Failed to submit review. Check console for details.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 max-w-lg w-full p-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {existingReview ? 'Edit Review' : 'Write a Review'}
              </h2>
              <p className="text-slate-400 text-sm mt-1">{filmTitle}</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-700 rounded-lg transition"
              aria-label="Close"
            >
              <X className="w-6 h-6 text-slate-400" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Rating */}
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-3">
                Your Rating
              </label>
              <div className="flex items-center gap-2">
                <StarRating
                  rating={rating}
                  onRatingChange={setRating}
                  size="lg"
                />
                {rating > 0 && (
                  <span className="text-lg font-semibold text-white ml-2">
                    {rating}/5
                  </span>
                )}
              </div>
            </div>

            {/* Comment */}
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-3">
                Your Review (Optional)
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your thoughts about this movie..."
                rows={5}
                maxLength={1000}
                className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
              />
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs text-slate-500">
                  {comment.length}/1000 characters
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || rating === 0}
                className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition"
              >
                {isSubmitting ? 'Submitting...' : existingReview ? 'Update Review' : 'Submit Review'}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
