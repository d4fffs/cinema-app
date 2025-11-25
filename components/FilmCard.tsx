'use client';

import { memo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Clock, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDuration } from '@/utils/timeFormatter';

interface FilmCardProps {
  film: {
    id: string;
    title: string;
    description: string | null;
    duration: number;
    price: number;
    image_url: string | null;
    rating: string | null;
    status?: string;
    average_rating?: number;
    total_reviews?: number;
    category?: {
      name: string;
    };
  };
  index?: number;
}

// Memoized to prevent unnecessary re-renders
const FilmCard = memo(function FilmCard({ film, index = 0 }: FilmCardProps) {
  const router = useRouter();
  
  // Smart logic: Check if film is actually upcoming based on release date
  const isUpcoming = (() => {
    if (!film.release_date) {
      return film.status === 'upcoming';
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const releaseDate = new Date(film.release_date);
    releaseDate.setHours(0, 0, 0, 0);
    
    // Film is upcoming if release date is in the future
    return releaseDate > today;
  })();

  const handleCardClick = () => {
    if (!isUpcoming) {
      router.push(`/film/${film.id}`);
    }
  };

  const handleBookNow = (e: React.MouseEvent) => {
    e.preventDefault(); 
    e.stopPropagation(); 
    // Redirect to film detail to select schedule
    router.push(`/film/${film.id}`); 
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.1 }}
      whileHover={{ y: -5 }}
      className="group"
    >
      <div 
        onClick={handleCardClick}
        className={`relative rounded-xl overflow-hidden shadow-lg hover:shadow-purple-500/20 transition-all duration-300 ${
          isUpcoming ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        {/* Image */}
        <div className="relative aspect-[2/3] overflow-hidden bg-slate-900">
          {film.image_url ? (
            <Image
              src={film.image_url}
              alt={film.title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
              className="object-cover group-hover:scale-110 transition-transform duration-500"
              priority={index < 3} // Priority loading untuk 3 gambar pertama
              loading={index < 3 ? undefined : 'lazy'} // Lazy loading untuk sisanya
              placeholder="blur"
              blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA3gAA//9k="
              quality={75} // Reduce quality slightly for faster loading
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-slate-800">
              <div className="text-slate-600 text-6xl">🎬</div>
            </div>
          )}

          {/* Hover Overlay with Title and Button */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-3 sm:p-4 md:p-6">
            {/* Title */}
            <h3 className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-white mb-2 sm:mb-3 md:mb-4 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300 line-clamp-2">
              {film.title}
            </h3>

            {/* Button - Hanya muncul jika bukan upcoming */}
            {!isUpcoming && (
              <button 
                onClick={handleBookNow}
                className="w-full py-2 sm:py-2.5 md:py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition transform translate-y-4 group-hover:translate-y-0 shadow-lg cursor-pointer z-20 relative"
              >
                Select Schedule
              </button>
            )}

            {/* Tampilkan "Coming Soon" untuk film upcoming */}
            {isUpcoming && (
              <div className="w-full py-2 sm:py-2.5 md:py-3 bg-slate-700/80 text-white text-xs sm:text-sm font-semibold rounded-lg text-center transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                Coming Soon
              </div>
            )}
          </div>

          {/* Top-Left: Age Rating Badge */}
          {film.rating && (
            <div className="absolute top-2 left-2 sm:top-3 sm:left-3 px-1.5 py-0.5 sm:px-2 sm:py-1 bg-purple-600/90 backdrop-blur-sm rounded text-[10px] sm:text-xs font-semibold text-white z-10">
              {film.rating}
            </div>
          )}

          {/* Top-Right Badges Stack */}
          <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex flex-col gap-2 z-10">
            {/* Upcoming Badge */}
            {isUpcoming && (
              <div className="px-2 py-0.5 sm:px-3 sm:py-1 bg-blue-600/90 backdrop-blur-sm rounded text-[10px] sm:text-xs font-semibold text-white">
                Upcoming
              </div>
            )}
            
            {/* Average Rating Badge - Show only if NOT upcoming and has rating */}
            {!isUpcoming && film.average_rating && film.average_rating > 0 && (
              <div className="px-1.5 py-0.5 sm:px-2 sm:py-1 bg-yellow-500/90 backdrop-blur-sm rounded text-[10px] sm:text-xs font-semibold text-white flex items-center gap-1">
                <Star className="w-3 h-3 fill-white" />
                {film.average_rating.toFixed(1)}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
});

export default FilmCard;