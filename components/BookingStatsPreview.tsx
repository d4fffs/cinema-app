'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Ticket, Clock, CheckCircle, ChevronRight, TrendingUp } from 'lucide-react';
import { useBookings } from '@/lib/hooks/useBookings';
import { formatCurrency } from '@/utils/formatCurrency';

interface BookingStatsPreviewProps {
  userId: string | undefined;
}

export default function BookingStatsPreview({ userId }: BookingStatsPreviewProps) {
  const router = useRouter();
  const { stats, isLoading } = useBookings(userId);

  if (isLoading) {
    return (
      <div className="w-full bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-700 rounded w-1/3"></div>
          <div className="h-20 bg-slate-700 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="w-full"
    >
      <button
        onClick={() => router.push('/bookings')}
        className="w-full bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 overflow-hidden hover:border-purple-500/50 transition-all hover:shadow-lg hover:shadow-purple-500/20 group"
      >
        <div className="bg-gradient-to-r from-purple-600/10 to-pink-600/10 border-b border-slate-700/50 p-6">
          <div className="flex items-center justify-between">
            <div className="text-left">
              <h2 className="text-xl font-bold text-white flex items-center gap-2 group-hover:text-purple-400 transition mb-2">
                <Ticket className="w-5 h-5 text-purple-400" />
                My Bookings
              </h2>
              <p className="text-slate-400 text-sm">View all your movie bookings and tickets</p>
            </div>
            <div className="text-purple-400 group-hover:translate-x-1 transition-transform">
              <ChevronRight className="w-6 h-6" />
            </div>
          </div>
        </div>

        {stats.totalBookings > 0 ? (
          <div className="p-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <div className="flex items-center justify-center w-10 h-10 bg-blue-600/20 rounded-lg mx-auto mb-2">
                  <Clock className="w-5 h-5 text-blue-400" />
                </div>
                <p className="text-2xl font-bold text-white">{stats.upcomingBookings}</p>
                <p className="text-xs text-slate-400 mt-1">Upcoming</p>
              </div>

              <div className="text-center">
                <div className="flex items-center justify-center w-10 h-10 bg-green-600/20 rounded-lg mx-auto mb-2">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
                <p className="text-2xl font-bold text-white">{stats.completedBookings}</p>
                <p className="text-xs text-slate-400 mt-1">Completed</p>
              </div>

              <div className="text-center">
                <div className="flex items-center justify-center w-10 h-10 bg-purple-600/20 rounded-lg mx-auto mb-2">
                  <Ticket className="w-5 h-5 text-purple-400" />
                </div>
                <p className="text-2xl font-bold text-white">{stats.totalBookings}</p>
                <p className="text-xs text-slate-400 mt-1">Total</p>
              </div>
            </div>

            {/* Total Spent */}
            <div className="bg-gradient-to-r from-purple-600/10 to-pink-600/10 rounded-xl p-4 border border-purple-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    Total Spent
                  </p>
                  <p className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                    {formatCurrency(stats.totalSpent)}
                  </p>
                </div>
                <div className="text-purple-400 group-hover:scale-110 transition-transform">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-700/50 rounded-full mb-3">
              <Ticket className="w-8 h-8 text-slate-500" />
            </div>
            <p className="text-slate-400 text-sm mb-2">No bookings yet</p>
            <p className="text-xs text-slate-500">Start booking your favorite movies!</p>
          </div>
        )}
      </button>
    </motion.div>
  );
}
