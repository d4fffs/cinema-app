import React from 'react';

export const FilmCardSkeleton = () => {
  return (
    <div className="group">
      <div className="relative rounded-xl overflow-hidden shadow-lg bg-slate-800/50 border border-slate-700/50">
        {/* Image Skeleton */}
        <div className="relative aspect-[2/3] bg-slate-700/50 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-slate-700/50 via-slate-600/50 to-slate-700/50 animate-shimmer"></div>
          
          {/* Rating Badge Skeleton */}
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 w-12 h-6 bg-slate-600/50 rounded animate-pulse"></div>
        </div>
      </div>
    </div>
  );
};

export const FilmDetailSkeleton = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="pt-20 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button Skeleton */}
          <div className="mb-6">
            <div className="h-6 w-32 bg-slate-700/50 rounded animate-pulse"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mb-8 md:mb-12">
            {/* Poster Skeleton */}
            <div className="md:col-span-1">
              <div className="relative aspect-[2/3] max-w-sm mx-auto md:max-w-none rounded-xl overflow-hidden bg-slate-700/50 animate-pulse">
                <div className="absolute inset-0 bg-gradient-to-r from-slate-700/50 via-slate-600/50 to-slate-700/50 animate-shimmer"></div>
              </div>
            </div>

            {/* Info Skeleton */}
            <div className="md:col-span-1 lg:col-span-2">
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-slate-700/50 space-y-4">
                {/* Badges */}
                <div className="flex gap-3">
                  <div className="h-7 w-16 bg-slate-700/50 rounded-lg animate-pulse"></div>
                  <div className="h-7 w-24 bg-slate-700/50 rounded-lg animate-pulse"></div>
                </div>

                {/* Title */}
                <div className="h-10 w-3/4 bg-slate-700/50 rounded animate-pulse"></div>

                {/* Meta Info */}
                <div className="flex gap-6">
                  <div className="h-5 w-24 bg-slate-700/50 rounded animate-pulse"></div>
                  <div className="h-5 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <div className="h-4 w-full bg-slate-700/50 rounded animate-pulse"></div>
                  <div className="h-4 w-full bg-slate-700/50 rounded animate-pulse"></div>
                  <div className="h-4 w-3/4 bg-slate-700/50 rounded animate-pulse"></div>
                </div>

                {/* Director */}
                <div className="space-y-2">
                  <div className="h-4 w-20 bg-slate-700/50 rounded animate-pulse"></div>
                  <div className="h-5 w-40 bg-slate-700/50 rounded animate-pulse"></div>
                </div>

                {/* Cast */}
                <div className="space-y-2">
                  <div className="h-4 w-16 bg-slate-700/50 rounded animate-pulse"></div>
                  <div className="h-5 w-64 bg-slate-700/50 rounded animate-pulse"></div>
                </div>

                {/* Price */}
                <div className="pt-6 border-t border-slate-700">
                  <div className="h-4 w-24 bg-slate-700/50 rounded animate-pulse mb-2"></div>
                  <div className="h-10 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                </div>
              </div>
            </div>
          </div>

          {/* Schedules Skeleton */}
          <div className="space-y-6">
            <div className="h-8 w-48 bg-slate-700/50 rounded animate-pulse"></div>
            
            {/* Date Selector Skeleton */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700/50">
              <div className="flex gap-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-16 w-24 bg-slate-700/50 rounded-lg animate-pulse"></div>
                ))}
              </div>
            </div>

            {/* Time Slots Skeleton */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 overflow-hidden">
              <div className="bg-slate-700/50 px-6 py-4 border-b border-slate-700/50">
                <div className="h-6 w-40 bg-slate-600/50 rounded animate-pulse"></div>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                    <div key={i} className="h-24 bg-slate-700/50 rounded-lg animate-pulse"></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BookingPageSkeleton = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="pt-20 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button Skeleton */}
          <div className="mb-6">
            <div className="h-6 w-24 bg-slate-700/50 rounded animate-pulse"></div>
          </div>

          {/* Title Skeleton */}
          <div className="mb-8 space-y-2">
            <div className="h-9 w-64 bg-slate-700/50 rounded animate-pulse"></div>
            <div className="h-5 w-96 bg-slate-700/50 rounded animate-pulse"></div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Seat Selector Skeleton */}
            <div className="lg:col-span-2">
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50">
                {/* Screen */}
                <div className="h-12 bg-slate-700/50 rounded-t-3xl mb-8 animate-pulse"></div>
                
                {/* Seats Grid */}
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
                    <div key={row} className="flex gap-2 justify-center">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((seat) => (
                        <div key={seat} className="w-8 h-8 bg-slate-700/50 rounded animate-pulse"></div>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Legend */}
                <div className="flex gap-6 justify-center mt-8">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-slate-700/50 rounded animate-pulse"></div>
                      <div className="h-4 w-20 bg-slate-700/50 rounded animate-pulse"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Summary Skeleton */}
            <div className="lg:col-span-1">
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50 space-y-6">
                {/* Film Info */}
                <div className="space-y-4">
                  <div className="h-32 bg-slate-700/50 rounded-lg animate-pulse"></div>
                  <div className="h-6 w-3/4 bg-slate-700/50 rounded animate-pulse"></div>
                  <div className="h-4 w-full bg-slate-700/50 rounded animate-pulse"></div>
                </div>

                {/* Details */}
                <div className="space-y-3 pt-6 border-t border-slate-700">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex justify-between">
                      <div className="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div>
                      <div className="h-4 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                    </div>
                  ))}
                </div>
                
                {/* Total */}
                <div className="pt-6 border-t border-slate-700">
                  <div className="flex justify-between mb-4">
                    <div className="h-6 w-20 bg-slate-700/50 rounded animate-pulse"></div>
                    <div className="h-6 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                  </div>
                  <div className="h-12 bg-slate-700/50 rounded-lg animate-pulse"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const HomePageSkeleton = ({ count = 10 }: { count?: number }) => {
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
        {Array.from({ length: count }, (_, i) => (
          <FilmCardSkeleton key={i} />
        ))}
      </div>
    </>
  );
};

export const ProfilePageSkeleton = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button Skeleton */}
          <div className="mb-8">
            <div className="h-6 w-32 bg-slate-700/50 rounded animate-pulse mb-4"></div>
            
            {/* Header Skeleton */}
            <div className="flex items-center gap-3 mb-2">
              <div className="w-14 h-14 bg-slate-700/50 rounded-xl animate-pulse"></div>
              <div className="space-y-2">
                <div className="h-10 w-48 bg-slate-700/50 rounded animate-pulse"></div>
                <div className="h-4 w-80 bg-slate-700/50 rounded animate-pulse"></div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Avatar Card Skeleton */}
            <div className="lg:col-span-1">
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-4 sm:p-6">
                <div className="text-center">
                  {/* Avatar Skeleton */}
                  <div className="relative inline-block mb-4">
                    <div className="w-32 h-32 rounded-full bg-slate-700/50 animate-pulse"></div>
                    <div className="absolute bottom-0 right-0 w-10 h-10 bg-slate-600/50 rounded-full animate-pulse"></div>
                  </div>

                  {/* Name & Email Skeleton */}
                  <div className="h-6 w-32 bg-slate-700/50 rounded animate-pulse mx-auto mb-1"></div>
                  <div className="h-4 w-48 bg-slate-700/50 rounded animate-pulse mx-auto mb-3"></div>
                  
                  {/* Badge Skeleton */}
                  <div className="h-7 w-24 bg-slate-700/50 rounded-full animate-pulse mx-auto"></div>

                  {/* Info Section Skeleton */}
                  <div className="mt-6 pt-6 border-t border-slate-700">
                    <div className="text-left space-y-3">
                      <div>
                        <div className="h-3 w-24 bg-slate-700/50 rounded animate-pulse mb-1"></div>
                        <div className="h-4 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                      </div>
                      <div>
                        <div className="h-3 w-24 bg-slate-700/50 rounded animate-pulse mb-1"></div>
                        <div className="h-4 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Form & Bookings Skeleton */}
            <div className="lg:col-span-2 space-y-6">
              {/* Personal Info Card Skeleton */}
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 overflow-hidden">
                <div className="bg-gradient-to-r from-purple-600/10 to-pink-600/10 border-b border-slate-700/50 p-6">
                  <div className="h-6 w-48 bg-slate-700/50 rounded animate-pulse mb-1"></div>
                  <div className="h-4 w-40 bg-slate-700/50 rounded animate-pulse"></div>
                </div>

                <div className="p-6 space-y-6">
                  {/* Input Fields Skeleton */}
                  {[1, 2, 3].map((i) => (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div>
                        <div className="h-3 w-12 bg-slate-700/50 rounded animate-pulse"></div>
                      </div>
                      <div className="h-12 bg-slate-700/50 rounded-xl animate-pulse"></div>
                    </div>
                  ))}

                  {/* Save Button Skeleton */}
                  <div className="pt-4">
                    <div className="h-12 bg-slate-700/50 rounded-xl animate-pulse"></div>
                  </div>
                </div>
              </div>

              {/* My Bookings Button Skeleton */}
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 overflow-hidden">
                <div className="bg-gradient-to-r from-purple-600/10 to-pink-600/10 p-6">
                  <div className="flex items-center justify-between">
                    <div className="text-left space-y-2">
                      <div className="h-6 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                      <div className="h-4 w-56 bg-slate-700/50 rounded animate-pulse"></div>
                    </div>
                    <div className="w-6 h-6 bg-slate-700/50 rounded animate-pulse"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};