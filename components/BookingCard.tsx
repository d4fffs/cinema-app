'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { Calendar, Clock, MapPin, Ticket, Film as FilmIcon, Download, QrCode } from 'lucide-react';
import { BookingData } from '@/lib/hooks/useBookings';
import BookingStatusBadge from './BookingStatusBadge';
import { formatCurrency } from '@/utils/formatCurrency';
import { format } from 'date-fns';

interface BookingCardProps {
  booking: BookingData;
  onViewTicket: (booking: BookingData) => void;
  index: number;
}

export default function BookingCard({ booking, onViewTicket, index }: BookingCardProps) {
  const scheduleTime = new Date(booking.film_schedules.start_time);
  const isUpcoming = booking.status === 'upcoming';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 overflow-hidden hover:border-purple-500/50 transition-all hover:shadow-lg hover:shadow-purple-500/10 group"
    >
      <div className="flex flex-col sm:flex-row">
        {/* Film Poster */}
        <div className="relative w-full sm:w-40 h-48 sm:h-auto flex-shrink-0 bg-slate-900">
          {booking.film_schedules.films.image_url ? (
            <Image
              src={booking.film_schedules.films.image_url}
              alt={booking.film_schedules.films.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <FilmIcon className="w-16 h-16 text-slate-600" />
            </div>
          )}
          
          {/* Rating Badge */}
          {booking.film_schedules.films.rating && (
            <div className="absolute top-3 left-3 px-2 py-1 bg-purple-600 rounded-lg text-xs font-bold text-white">
              {booking.film_schedules.films.rating}
            </div>
          )}

          {/* Status Badge - Mobile */}
          <div className="absolute top-3 right-3 sm:hidden">
            <BookingStatusBadge status={booking.status!} size="sm" />
          </div>
        </div>

        {/* Booking Details */}
        <div className="flex-1 p-4 sm:p-6">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="text-lg sm:text-xl font-bold text-white mb-1 group-hover:text-purple-400 transition line-clamp-1">
                {booking.film_schedules.films.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 font-mono">
                Booking Code: <span className="text-purple-400 font-semibold">{booking.booking_code}</span>
              </p>
            </div>
            
            {/* Status Badge - Desktop */}
            <div className="hidden sm:block ml-4">
              <BookingStatusBadge status={booking.status!} />
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Date & Time</p>
                <p className="text-sm text-white font-medium">
                  {format(scheduleTime, 'EEE, dd MMM yyyy')}
                </p>
                <p className="text-sm text-slate-300">
                  {format(scheduleTime, 'HH:mm')}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Location</p>
                <p className="text-sm text-white font-medium">
                  {booking.film_schedules.branches.name}
                </p>
                <p className="text-xs text-slate-400 line-clamp-1">
                  Studio {booking.film_schedules.studio_number}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Ticket className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Seats</p>
                <p className="text-sm text-white font-medium">
                  {booking.total_seats} {booking.total_seats === 1 ? 'Seat' : 'Seats'}
                </p>
                <p className="text-xs text-slate-400">
                  {booking.seat_numbers?.join(', ') || booking.seats.join(', ')}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Duration</p>
                <p className="text-sm text-white font-medium">
                  {booking.film_schedules.films.duration} minutes
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-700/50">
            <div>
              <p className="text-xs text-slate-500 mb-1">Total Price</p>
              <p className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                {formatCurrency(booking.total_price)}
              </p>
            </div>

            {/* Action Buttons */}
            {isUpcoming && (
              <button
                onClick={() => onViewTicket(booking)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition transform hover:scale-105 shadow-lg shadow-purple-500/20"
              >
                <QrCode className="w-4 h-4" />
                <span className="hidden sm:inline">View Ticket</span>
                <span className="sm:hidden">Ticket</span>
              </button>
            )}

            {booking.status === 'completed' && (
              <button
                onClick={() => onViewTicket(booking)}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Download</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
