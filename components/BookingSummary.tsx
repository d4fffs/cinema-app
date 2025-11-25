'use client';

import { Film, MapPin, Calendar, Clock, Ticket } from 'lucide-react';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDate } from '@/utils/timeFormatter';

interface BookingSummaryProps {
  film: {
    title: string;
    image_url: string | null;
    price: number;
  };
  schedule: {
    start_time: string;
    studio_number: number;
    branches: {
      name: string;
      location: string;
    };
  };
  selectedSeats: string[]; // ✅ Ini sekarang berisi nomor seat seperti "A1", "B5"
  onConfirm: () => void;
  isLoading?: boolean;
}

export default function BookingSummary({
  film,
  schedule,
  selectedSeats,
  onConfirm,
  isLoading = false,
}: BookingSummaryProps) {
  const totalPrice = selectedSeats.length * film.price;

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-slate-700/50 lg:sticky lg:top-24">
      <h3 className="text-lg sm:text-xl font-bold text-white mb-4 sm:mb-6">Booking Summary</h3>

      {/* Film Info */}
      <div className="space-y-4 mb-6 pb-6 border-b border-slate-700">
        <div className="flex items-start gap-3">
          <Film className="w-5 h-5 text-purple-400 mt-1" />
          <div>
            <p className="text-sm text-slate-400">Movie</p>
            <p className="text-white font-semibold">{film.title}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 text-purple-400 mt-1" />
          <div>
            <p className="text-sm text-slate-400">Location</p>
            <p className="text-white font-semibold">{schedule.branches.name}</p>
            <p className="text-sm text-slate-400">{schedule.branches.location}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Calendar className="w-5 h-5 text-purple-400 mt-1" />
          <div>
            <p className="text-sm text-slate-400">Date & Time</p>
            <p className="text-white font-semibold">{formatDate(schedule.start_time)}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-purple-400 mt-1" />
          <div>
            <p className="text-sm text-slate-400">Studio</p>
            <p className="text-white font-semibold">Studio {schedule.studio_number}</p>
          </div>
        </div>
      </div>

      {/* Selected Seats */}
      <div className="mb-6 pb-6 border-b border-slate-700">
        <div className="flex items-start gap-3 mb-3">
          <Ticket className="w-5 h-5 text-purple-400 mt-1" />
          <div className="flex-1">
            <p className="text-sm text-slate-400 mb-2">Selected Seats</p>
            {selectedSeats.length === 0 ? (
              <p className="text-slate-500 text-sm">No seats selected</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {/* ✅ Tampilkan nomor seat dengan styling yang lebih baik */}
                {selectedSeats.map((seat, idx) => (
                  <span
                    key={`${seat}-${idx}`}
                    className="px-3 py-1.5 bg-purple-600/20 text-purple-400 rounded-lg text-sm font-mono font-semibold border border-purple-600/30"
                  >
                    {seat}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Price Breakdown */}
      <div className="space-y-3 mb-6">
        <div className="flex justify-between text-slate-400">
          <span>Price per seat</span>
          <span>{formatCurrency(film.price)}</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>Number of seats</span>
          <span>{selectedSeats.length}</span>
        </div>
        <div className="flex justify-between text-xl font-bold text-white pt-3 border-t border-slate-700">
          <span>Total</span>
          <span className="text-purple-400">{formatCurrency(totalPrice)}</span>
        </div>
      </div>

      {/* Confirm Button */}
      <button
        onClick={onConfirm}
        disabled={selectedSeats.length === 0 || isLoading}
        className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
      >
        {isLoading ? (
          <span className="flex items-center justify-center">
            <svg
              className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            Processing...
          </span>
        ) : (
          'Confirm Booking'
        )}
      </button>

      <p className="text-xs text-slate-500 text-center mt-4">
        By confirming, you agree to our terms and conditions
      </p>
    </div>
  );
}