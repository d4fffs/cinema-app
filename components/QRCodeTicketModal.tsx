'use client';

import { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Calendar, MapPin, Ticket, Clock } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { BookingData } from '@/lib/hooks/useBookings';
import { formatCurrency } from '@/utils/formatCurrency';
import { format } from 'date-fns';
import Image from 'next/image';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface QRCodeModalProps {
  booking: BookingData | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function QRCodeModal({ booking, isOpen, onClose }: QRCodeModalProps) {
  const ticketRef = useRef<HTMLDivElement>(null);

  if (!booking) return null;

  const scheduleTime = new Date(booking.film_schedules.start_time);

  const handleDownloadPDF = async () => {
    if (!ticketRef.current) return;

    try {
      const canvas = await html2canvas(ticketRef.current, {
        scale: 2,
        backgroundColor: '#1e293b',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 190;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
      pdf.save(`ticket-${booking.booking_code}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-slate-800 rounded-2xl border border-slate-700 max-w-2xl w-full my-8 overflow-hidden shadow-2xl"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6 flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-white mb-1">Your Ticket</h3>
                  <p className="text-purple-100 text-sm">
                    Booking Code: <span className="font-mono font-bold">{booking.booking_code}</span>
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="text-white hover:bg-white/20 p-2 rounded-lg transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Ticket Content */}
              <div ref={ticketRef} className="p-6 bg-slate-800">
                {/* Film Info */}
                <div className="flex gap-4 mb-6">
                  <div className="relative w-24 h-36 flex-shrink-0 rounded-lg overflow-hidden bg-slate-900">
                    {booking.film_schedules.films.image_url ? (
                      <Image
                        src={booking.film_schedules.films.image_url}
                        alt={booking.film_schedules.films.title}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Ticket className="w-12 h-12 text-slate-600" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1">
                    <h4 className="text-2xl font-bold text-white mb-2">
                      {booking.film_schedules.films.title}
                    </h4>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-slate-300">
                        <Calendar className="w-4 h-4 text-purple-400" />
                        <span className="text-sm">
                          {format(scheduleTime, 'EEEE, dd MMMM yyyy')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-300">
                        <Clock className="w-4 h-4 text-purple-400" />
                        <span className="text-sm">
                          {format(scheduleTime, 'HH:mm')} ({booking.film_schedules.films.duration} min)
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-300">
                        <MapPin className="w-4 h-4 text-purple-400" />
                        <span className="text-sm">
                          {booking.film_schedules.branches.name} - Studio {booking.film_schedules.studio_number}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-slate-700 my-6"></div>

                {/* Seats & Price */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <p className="text-slate-500 text-sm mb-1">Seats</p>
                    <p className="text-white font-semibold text-lg">
                      {booking.seat_numbers?.join(', ') || booking.seats.join(', ')}
                    </p>
                    <p className="text-slate-400 text-sm">
                      {booking.total_seats} {booking.total_seats === 1 ? 'Seat' : 'Seats'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-sm mb-1">Total Price</p>
                    <p className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 font-bold text-2xl">
                      {formatCurrency(booking.total_price)}
                    </p>
                  </div>
                </div>

                {/* QR Code */}
                <div className="bg-white p-6 rounded-xl flex flex-col items-center">
                  <QRCodeSVG
                    value={JSON.stringify({
                      bookingCode: booking.booking_code,
                      filmTitle: booking.film_schedules.films.title,
                      scheduleTime: booking.film_schedules.start_time,
                      seats: booking.seat_numbers || booking.seats,
                      totalPrice: booking.total_price,
                    })}
                    size={200}
                    level="H"
                    includeMargin={true}
                  />
                  <p className="text-slate-800 text-sm font-semibold mt-3">
                    Scan this code at the cinema
                  </p>
                </div>

                {/* Important Notice */}
                <div className="mt-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                  <p className="text-amber-300 text-sm">
                    <strong>Important:</strong> Please arrive 15 minutes before showtime. 
                    Show this QR code at the entrance for verification.
                  </p>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-6 bg-slate-900/50 border-t border-slate-700 flex gap-3">
                <button
                  onClick={handleDownloadPDF}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition transform hover:scale-105 shadow-lg shadow-purple-500/20"
                >
                  <Download className="w-5 h-5" />
                  Download as PDF
                </button>
                <button
                  onClick={onClose}
                  className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
