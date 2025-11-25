'use client';

import { X, Download, Calendar, MapPin, Clock, Film } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDate } from '@/utils/timeFormatter';
import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';

interface Booking {
  id: string;
  booking_code: string;
  total_seats: number;
  total_price: number;
  seats: string[];
  seat_numbers?: string[];
  booking_date: string;
  payment_status: string;
  qr_code?: string | null;
  film_schedules: {
    start_time: string;
    studio_number: number;
    branches: {
      name: string;
      location: string;
    };
    films: {
      title: string;
      image_url: string | null;
    };
  };
}

interface QRCodeModalProps {
  booking: Booking | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function QRCodeModal({ booking, isOpen, onClose }: QRCodeModalProps) {
  const [seatNumbers, setSeatNumbers] = useState<string[]>([]);
  const [isLoadingSeats, setIsLoadingSeats] = useState(false);

  // Fetch seat numbers from seat IDs
  useEffect(() => {
    const fetchSeatNumbers = async () => {
      if (!booking || !booking.seats || booking.seats.length === 0) {
        setSeatNumbers([]);
        return;
      }

      // Check if seat_numbers already exist
      if (booking.seat_numbers && booking.seat_numbers.length > 0) {
        setSeatNumbers(booking.seat_numbers);
        return;
      }

      // Otherwise fetch from seats table
      setIsLoadingSeats(true);
      try {
        const { data, error } = await supabase
          .from('seats')
          .select('seat_number')
          .in('id', booking.seats)
          .order('seat_number');

        if (error) throw error;

        const numbers = data?.map(s => s.seat_number) || [];
        setSeatNumbers(numbers);
      } catch (error) {
        console.error('Error fetching seat numbers:', error);
        setSeatNumbers(booking.seats); // Fallback to IDs
      } finally {
        setIsLoadingSeats(false);
      }
    };

    if (isOpen && booking) {
      fetchSeatNumbers();
    }
  }, [booking, isOpen]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      window.addEventListener('keydown', handleEsc);
    }

    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !booking) return null;

  const downloadQR = () => {
    const svg = document.getElementById('qr-code-svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `ticket-${booking.booking_code}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-700/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-slate-900/95 backdrop-blur-sm border-b border-slate-700/50 p-6 flex items-center justify-between z-10">
          <div>
            <h2 className="text-2xl font-bold text-white">Your Ticket</h2>
            <p className="text-sm text-slate-400 mt-1">
              Booking Code: <span className="text-purple-400 font-mono">{booking.booking_code}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* QR Code Section */}
          <div className="flex flex-col items-center bg-white p-8 rounded-xl">
            <QRCodeSVG
              id="qr-code-svg"
              value={booking.qr_code || booking.booking_code}
              size={256}
              level="H"
              includeMargin={true}
            />
            <p className="text-slate-600 text-sm mt-4 font-semibold">
              Show this QR code at the cinema
            </p>
          </div>

          {/* Movie Info */}
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50 space-y-4">
            <div className="flex items-start gap-4">
              {booking.film_schedules.films.image_url && (
                <img
                  src={booking.film_schedules.films.image_url}
                  alt={booking.film_schedules.films.title}
                  className="w-24 h-36 object-cover rounded-lg"
                />
              )}
              <div className="flex-1 space-y-3">
                <div className="flex items-start gap-3">
                  <Film className="w-5 h-5 text-purple-400 mt-1 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-slate-400">Movie</p>
                    <p className="text-white font-bold text-lg">
                      {booking.film_schedules.films.title}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-purple-400 mt-1 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-slate-400">Location</p>
                    <p className="text-white font-semibold">
                      {booking.film_schedules.branches.name}
                    </p>
                    <p className="text-sm text-slate-400">
                      {booking.film_schedules.branches.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-purple-400 mt-1 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-slate-400">Date & Time</p>
                    <p className="text-white font-semibold">
                      {formatDate(booking.film_schedules.start_time)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-purple-400 mt-1 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-slate-400">Studio</p>
                    <p className="text-white font-semibold">
                      Studio {booking.film_schedules.studio_number}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Booking Details */}
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50 space-y-3">
            <div className="flex justify-between items-start">
              <span className="text-slate-400">Seats</span>
              <span className="text-white font-semibold text-right">
                {isLoadingSeats ? (
                  <span className="text-slate-500">Loading...</span>
                ) : seatNumbers.length > 0 ? (
                  seatNumbers.join(', ')
                ) : (
                  <span className="text-slate-500">No seats</span>
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Total Seats</span>
              <span className="text-white font-semibold">{booking.total_seats}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-slate-700">
              <span className="text-slate-400 font-semibold">Total Price</span>
              <span className="text-purple-400 font-bold text-xl">
                {formatCurrency(booking.total_price)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Payment Status</span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  booking.payment_status === 'paid'
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-yellow-500/20 text-yellow-400'
                }`}
              >
                {booking.payment_status.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={downloadQR}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition"
            >
              <Download className="w-5 h-5" />
              Download QR Code
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition"
            >
              Close
            </button>
          </div>

          {/* Info */}
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
            <p className="text-blue-400 text-sm text-center">
              💡 Please arrive 15 minutes before showtime
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}