"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import { QrCode } from "lucide-react";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDate } from "@/utils/timeFormatter";

interface Booking {
  id: string;
  booking_code: string;
  seats: string[];
  seat_numbers?: string[]; // ✅ Tambahkan ini untuk nomor seat
  total_price: number;
  total_seats: number;
  payment_status: string;
  booking_date: string;
  qr_code?: string | null;
  film_schedules: {
    start_time: string;
    studio_number: number;
    films: {
      title: string;
      image_url: string;
    };
    branches: {
      name: string;
      location: string;
    };
  };
}

interface BookingHistoryTableProps {
  bookings: Booking[];
  onViewTicket: (booking: Booking) => void;
}

// Memoized to prevent re-render when bookings don't change
const BookingHistoryTable = memo(function BookingHistoryTable({
  bookings,
  onViewTicket,
}: BookingHistoryTableProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-600/20 text-green-400 border-green-600/30";
      case "pending":
        return "bg-yellow-600/20 text-yellow-400 border-yellow-600/30";
      case "cancelled":
        return "bg-red-600/20 text-red-400 border-red-600/30";
      default:
        return "bg-slate-600/20 text-slate-400 border-slate-600/30";
    }
  };

  // ✅ Fungsi untuk mendapatkan nomor seat yang akan ditampilkan
  const getDisplaySeats = (booking: Booking) => {
    // Prioritaskan seat_numbers jika ada, fallback ke seats (IDs)
    return booking.seat_numbers && booking.seat_numbers.length > 0
      ? booking.seat_numbers
      : booking.seats;
  };

  return (
    <>
      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-700">
              <th className="text-left py-4 px-4 text-sm font-semibold text-slate-400">
                Booking Code
              </th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-slate-400">
                Movie
              </th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-slate-400">
                Date & Time
              </th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-slate-400">
                Seats
              </th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-slate-400">
                Total
              </th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-slate-400">
                Status
              </th>
              <th className="text-center py-4 px-4 text-sm font-semibold text-slate-400">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
          {bookings.map((booking) => {
            const displaySeats = getDisplaySeats(booking);
            
            return (
              <motion.tr
                key={booking.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="border-b border-slate-800 hover:bg-slate-800/30 transition"
              >
                <td className="py-4 px-4">
                  <span className="font-mono text-sm text-purple-400">
                    {booking.booking_code}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <div>
                    <p className="text-white font-medium">
                      {booking.film_schedules.films.title}
                    </p>
                    <p className="text-xs text-slate-400">
                      {booking.film_schedules.branches.name}
                    </p>
                  </div>
                </td>
                <td className="py-4 px-4">
                  <p className="text-sm text-slate-300">
                    {formatDate(booking.film_schedules.start_time)}
                  </p>
                  <p className="text-xs text-slate-400">
                    Studio {booking.film_schedules.studio_number}
                  </p>
                </td>
                <td className="py-4 px-4">
                  <div className="flex flex-wrap gap-1">
                    {/* ✅ Tampilkan nomor seat, bukan ID */}
                    {displaySeats.slice(0, 3).map((seat, idx) => (
                      <span
                        key={`${booking.id}-seat-${idx}`}
                        className="px-2 py-1 bg-purple-600/20 text-purple-400 rounded text-xs font-mono font-semibold"
                      >
                        {seat}
                      </span>
                    ))}
                    {displaySeats.length > 3 && (
                      <span className="px-2 py-1 bg-slate-700 text-slate-400 rounded text-xs">
                        +{displaySeats.length - 3}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-4 px-4">
                  <span className="text-white font-semibold">
                    {formatCurrency(booking.total_price)}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <span
                    className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(
                      booking.payment_status
                    )}`}
                  >
                    {booking.payment_status}
                  </span>
                </td>
                <td className="py-4 px-4 text-center">
                  <button
                    onClick={() => onViewTicket(booking)}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm transition transform hover:scale-105"
                  >
                    <QrCode className="w-4 h-4" />
                    View Ticket
                  </button>
                </td>
              </motion.tr>
            );
          })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-4 p-4">
        {bookings.map((booking) => {
          const displaySeats = getDisplaySeats(booking);

          return (
            <motion.div
              key={booking.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-slate-700/30 rounded-xl overflow-hidden border border-slate-700"
            >
              {/* Card Header */}
              <div className="bg-slate-700/50 p-4 border-b border-slate-600">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1">
                    <h3 className="text-white font-semibold text-base line-clamp-1">
                      {booking.film_schedules.films.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {booking.film_schedules.branches.name}
                    </p>
                  </div>
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-semibold border flex-shrink-0 ${getStatusColor(
                      booking.payment_status
                    )}`}
                  >
                    {booking.payment_status}
                  </span>
                </div>
                <p className="font-mono text-xs text-purple-400">
                  {booking.booking_code}
                </p>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3">
                {/* Date & Time */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Date & Time</span>
                  <div className="text-right">
                    <p className="text-white font-medium">
                      {formatDate(booking.film_schedules.start_time)}
                    </p>
                    <p className="text-xs text-slate-400">
                      Studio {booking.film_schedules.studio_number}
                    </p>
                  </div>
                </div>

                {/* Seats */}
                <div className="flex items-start justify-between text-sm">
                  <span className="text-slate-400">Seats</span>
                  <div className="flex flex-wrap gap-1 justify-end max-w-[60%]">
                    {displaySeats.slice(0, 4).map((seat, idx) => (
                      <span
                        key={`${booking.id}-mobile-seat-${idx}`}
                        className="px-2 py-0.5 bg-purple-600/20 text-purple-400 rounded text-xs font-mono font-semibold"
                      >
                        {seat}
                      </span>
                    ))}
                    {displaySeats.length > 4 && (
                      <span className="px-2 py-0.5 bg-slate-600 text-slate-300 rounded text-xs">
                        +{displaySeats.length - 4}
                      </span>
                    )}
                  </div>
                </div>

                {/* Total Price */}
                <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-600">
                  <span className="text-slate-400">Total</span>
                  <span className="text-white font-bold text-base">
                    {formatCurrency(booking.total_price)}
                  </span>
                </div>

                {/* View Ticket Button */}
                <button
                  onClick={() => onViewTicket(booking)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-semibold transition"
                >
                  <QrCode className="w-4 h-4" />
                  View Ticket
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </>
  );
});

export default BookingHistoryTable;