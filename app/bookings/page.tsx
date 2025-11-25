'use client';

import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Ticket, Calendar, ArrowLeft, Film } from 'lucide-react';
import Navbar from '@/components/Navbar';
import BookingCard from '@/components/BookingCard';
import BookingStatsCards from '@/components/BookingStatsCards';
import BookingFilter from '@/components/BookingFilter';
import QRCodeTicketModal from '@/components/QRCodeTicketModal';
import { useAuthStore } from '@/lib/store';
import { useBookings, BookingData } from '@/lib/hooks/useBookings';
import toast from 'react-hot-toast';
import { useEffect } from 'react';

export default function BookingsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuthStore();
  const { bookings, allBookings, stats, isLoading, activeFilter, filterBookings } = useBookings(user?.id);
  const [selectedBooking, setSelectedBooking] = useState<BookingData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    
    if (!user) {
      toast.error('Please login first');
      router.push('/login');
    }
  }, [user, authLoading, router]);

  const handleViewTicket = (booking: BookingData) => {
    setSelectedBooking(booking);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setTimeout(() => setSelectedBooking(null), 300);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Navbar />
        <div className="pt-20 pb-16 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-700 border-t-purple-600"></div>
            <p className="text-slate-400 mt-4">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar />

      <div className="pt-20 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 text-slate-400 hover:text-white transition mb-4 group"
            >
              <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
              <span className="text-sm font-medium">Back</span>
            </button>

            <div className="flex items-center gap-3 mb-2">
              <div className="bg-purple-600/20 p-3 rounded-xl backdrop-blur-sm">
                <Ticket className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-white">My Bookings</h1>
                <p className="text-slate-400 mt-1">View your booking history and tickets</p>
              </div>
            </div>
          </motion.div>

          {/* Stats Cards */}
          {!isLoading && allBookings.length > 0 && (
            <BookingStatsCards stats={stats} />
          )}

          {/* Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            {isLoading ? (
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-12 text-center">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-700 border-t-purple-600"></div>
                <p className="text-slate-400 mt-4">Loading bookings...</p>
              </div>
            ) : allBookings.length === 0 ? (
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-12 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-700/50 rounded-full mb-6">
                  <Calendar className="w-10 h-10 text-slate-500" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">No bookings yet</h3>
                <p className="text-slate-400 mb-6">
                  You haven't made any bookings. Start booking your favorite movies!
                </p>
                <button
                  onClick={() => router.push('/')}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition transform hover:scale-105 shadow-lg shadow-purple-500/20"
                >
                  Browse Movies
                </button>
              </div>
            ) : (
              <>
                {/* Filter */}
                <BookingFilter
                  activeFilter={activeFilter}
                  onFilterChange={filterBookings}
                  counts={{
                    all: allBookings.length,
                    upcoming: stats.upcomingBookings,
                    completed: stats.completedBookings,
                    cancelled: stats.cancelledBookings,
                  }}
                />

                {/* Bookings Grid */}
                {bookings.length === 0 ? (
                  <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-12 text-center">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-700/50 rounded-full mb-6">
                      <Film className="w-10 h-10 text-slate-500" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">
                      No {activeFilter !== 'all' ? activeFilter : ''} bookings found
                    </h3>
                    <p className="text-slate-400 mb-6">
                      Try selecting a different filter to view other bookings.
                    </p>
                    <button
                      onClick={() => filterBookings('all')}
                      className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition"
                    >
                      View All Bookings
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookings.map((booking, index) => (
                      <BookingCard
                        key={booking.id}
                        booking={booking}
                        onViewTicket={handleViewTicket}
                        index={index}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </motion.div>
        </div>
      </div>

      {/* QR Code Modal */}
      <Suspense fallback={null}>
        <QRCodeTicketModal
          booking={selectedBooking}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
        />
      </Suspense>
    </div>
  );
}