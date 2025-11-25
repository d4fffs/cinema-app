"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Armchair, Check, X } from "lucide-react";
import supabase from "@/lib/supabaseClient";
import toast from "react-hot-toast";
import { useAutoRefresh } from "@/lib/hooks/useAutoRefresh";

interface SeatWithBooking {
  id: string;
  seat_number: string;
  seat_type: string;
  booking_id: string | null;
  booking_status: string | null;
  booking_user_id: string | null;
  booking_payment_status: string | null; // ✅ Tambah payment status
  expires_at: string | null;
}

interface Props {
  filmScheduleId: string;
  onSeatSelected: (seatIds: string[], seatNumbers: string[]) => void;
}

export default function SeatBookingComponent({
  filmScheduleId,
  onSeatSelected,
}: Props) {
  // ✅ Will fetch branch_id and studio_number from schedule
  const [seats, setSeats] = useState<SeatWithBooking[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const checkUser = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setUserId(user?.id || null);
  }, []);

  const fetchSeats = useCallback(async () => {
    try {
      setIsLoading(true);

      // ✅ First get schedule to know which studio/branch
      const { data: scheduleData, error: scheduleError } = await supabase
        .from('film_schedules')
        .select('branch_id, studio_number')
        .eq('id', filmScheduleId)
        .single();

      if (scheduleError) {
        console.error("Error fetching schedule:", scheduleError);
        throw scheduleError;
      }

      if (!scheduleData) {
        throw new Error("Schedule not found");
      }

      // ✅ Fetch seats for this branch and studio
      const { data: seatsData, error: seatsError } = await supabase
        .from('seats')
        .select('id, seat_number, seat_type, is_available')
        .eq('branch_id', scheduleData.branch_id)
        .eq('studio_number', scheduleData.studio_number)
        .eq('is_available', true)
        .order('seat_number');

      if (seatsError) {
        console.error("Error fetching seats:", seatsError);
        throw seatsError;
      }

      // ✅ Then fetch seat bookings for this schedule (ALL statuses including 'available')
      const { data: bookingsData, error: bookingsError } = await supabase
        .from('seat_bookings')
        .select(`
          id,
          seat_id,
          film_schedule_id,
          status,
          user_id,
          booking_id,
          expires_at,
          reserved_at,
          booked_at
        `)
        .eq('film_schedule_id', filmScheduleId);

      if (bookingsError) {
        console.error("Error fetching bookings:", bookingsError);
        throw bookingsError;
      }

      // ✅ Fetch payment statuses for booked seats
      const bookingIds = (bookingsData || [])
        .filter(b => b.booking_id)
        .map(b => b.booking_id);
      
      let paymentsMap: Record<string, string> = {};
      
      if (bookingIds.length > 0) {
        const { data: paymentsData, error: paymentsError } = await supabase
          .from('bookings')
          .select('id, payment_status')
          .in('id', bookingIds);

        if (!paymentsError && paymentsData) {
          paymentsMap = paymentsData.reduce((acc, p) => {
            acc[p.id] = p.payment_status;
            return acc;
          }, {} as Record<string, string>);
        }
      }

      // ✅ Transform data untuk format yang dibutuhkan
      const transformedSeats: SeatWithBooking[] = (seatsData || []).map((seat: any) => {
        // Find booking record for this seat (will always exist with status: 'available', 'reserved', or 'booked')
        const booking = (bookingsData || []).find((sb: any) => sb.seat_id === seat.id);

        // Determine effective status
        let effectiveStatus = booking?.status || 'available';
        
        // If reserved but expired, treat as available
        if (
          booking?.status === 'reserved' && 
          booking.expires_at && 
          new Date(booking.expires_at) < new Date()
        ) {
          effectiveStatus = 'available';
        }

        return {
          id: seat.id,
          seat_number: seat.seat_number,
          seat_type: seat.seat_type,
          booking_id: booking?.booking_id || null,
          booking_status: effectiveStatus,
          booking_user_id: booking?.user_id || null,
          booking_payment_status: booking?.booking_id ? paymentsMap[booking.booking_id] || null : null,
          expires_at: booking?.expires_at || null,
        };
      });

      setSeats(transformedSeats);
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Gagal memuat data kursi");
    } finally {
      setIsLoading(false);
    }
  }, [filmScheduleId]);

  // Auto-refresh when tab becomes visible
  useAutoRefresh({
    enabled: true,
    onRefresh: fetchSeats,
  });

  useEffect(() => {
    checkUser();
    fetchSeats();
    
    // Setup realtime subscription untuk real-time updates
    const channel = supabase
      .channel(`seat-bookings-${filmScheduleId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'seat_bookings',
          filter: `film_schedule_id=eq.${filmScheduleId}`
        },
        () => {
          // Only refetch when actual changes happen
          fetchSeats();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filmScheduleId]);

  const cancelBooking = async (seatId: string) => {
    if (!userId) {
      toast.error("Silakan login terlebih dahulu");
      return;
    }

    try {
      // ✅ First check if this booking exists
      const { data: existingBooking, error: checkError } = await supabase
        .from("seat_bookings")
        .select('id, status, user_id, booking_id')
        .eq("seat_id", seatId)
        .eq("film_schedule_id", filmScheduleId)
        .in("status", ["reserved", "booked"])
        .maybeSingle();

      if (checkError) {
        console.error("Error checking booking:", checkError);
        toast.error("Kursi tidak ditemukan");
        return;
      }

      if (!existingBooking) {
        toast.error("Booking tidak ditemukan");
        return;
      }

      // Check if it's the user's booking
      if (existingBooking.user_id !== userId) {
        toast.error("Ini bukan booking Anda");
        return;
      }

      // Check if confirmed (cannot cancel) by fetching payment status separately
      if (existingBooking.booking_id) {
        const { data: bookingData } = await supabase
          .from("bookings")
          .select('payment_status')
          .eq("id", existingBooking.booking_id)
          .single();
        
        if (bookingData?.payment_status === "confirmed") {
          toast.error("Booking sudah dikonfirmasi dan tidak dapat dibatalkan");
          return;
        }
      }

      const { data: updateResult, error: updateError } = await supabase
        .from("seat_bookings")
        .update({
          status: "available",
          user_id: null,
          booking_id: null,
          reserved_at: null,
          booked_at: null,
          expires_at: null,
        })
        .eq("id", existingBooking.id)
        .select();

      if (updateError) {
        console.error("Error canceling:", updateError);
        console.error("Update details:", {
          bookingId: existingBooking.id,
          seatId: seatId,
          userId: userId,
          existingUserId: existingBooking.user_id,
          status: existingBooking.status,
          errorCode: updateError.code,
          errorMessage: updateError.message,
          errorDetails: updateError.details,
          errorHint: updateError.hint
        });
        
        // Better error messages based on error type
        if (updateError.code === 'PGRST116') {
          toast.error("Tidak bisa membatalkan booking ini. RLS policy error.");
        } else {
          toast.error(`Gagal membatalkan: ${updateError.message}`);
        }
        return;
      }

      if (!updateResult || updateResult.length === 0) {
        console.warn("No rows updated. Possible RLS policy issue.");
        console.warn("Details:", {
          bookingId: existingBooking.id,
          userId: userId,
          existingUserId: existingBooking.user_id
        });
        toast.error("Tidak bisa membatalkan booking ini. Silakan refresh halaman.");
        return;
      }

      toast.success("Kursi dibatalkan");
      
      // Update selected seats
      const newSelected = selectedSeats.filter((id) => id !== seatId);
      setSelectedSeats(newSelected);
      updateParentSelection(newSelected);
      
      await fetchSeats();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Gagal membatalkan booking");
    }
  };

  const handleResetAll = async () => {
    if (selectedSeats.length === 0) return;
    if (!userId) return;

    try {
      // ✅ Get all bookings for these seats to verify ownership
      const { data: bookings, error: fetchError } = await supabase
        .from("seat_bookings")
        .select('id, seat_id, status, user_id, booking_id')
        .in("seat_id", selectedSeats)
        .eq("film_schedule_id", filmScheduleId)
        .eq("user_id", userId)
        .in("status", ["reserved"]); // Only cancel 'reserved', not 'booked'

      if (fetchError) {
        console.error("Error fetching bookings:", fetchError);
        throw fetchError;
      }

      if (!bookings || bookings.length === 0) {
        toast.error("Tidak ada booking yang bisa dibatalkan");
        return;
      }

      // Get booking IDs to check payment status
      const bookingIds = bookings
        .filter(b => b.booking_id)
        .map(b => b.booking_id!);

      let confirmedBookingIds: string[] = [];

      if (bookingIds.length > 0) {
        const { data: paymentsData } = await supabase
          .from("bookings")
          .select('id, payment_status')
          .in('id', bookingIds)
          .eq('payment_status', 'confirmed');

        confirmedBookingIds = (paymentsData || []).map(p => p.id);
      }

      // Filter out confirmed bookings
      const cancellableIds = bookings
        .filter(b => !b.booking_id || !confirmedBookingIds.includes(b.booking_id))
        .map(b => b.id);

      if (cancellableIds.length === 0) {
        toast.error("Semua booking sudah dikonfirmasi");
        return;
      }

      // UPDATE all temporary reservations back to 'available'
      // Remove .eq("user_id", userId) to avoid RLS conflicts since we already filtered by user_id above
      const { error: updateError } = await supabase
        .from("seat_bookings")
        .update({
          status: "available",
          user_id: null,
          booking_id: null,
          reserved_at: null,
          booked_at: null,
          expires_at: null,
        })
        .in("id", cancellableIds);

      if (updateError) {
        console.error("Error resetting:", updateError);
        console.error("Reset error details:", {
          errorCode: updateError.code,
          errorMessage: updateError.message,
          errorDetails: updateError.details,
          cancellableIds: cancellableIds
        });
        toast.error(`Gagal reset: ${updateError.message}`);
        return;
      }

      toast.success(`${cancellableIds.length} kursi dibatalkan`);
      setSelectedSeats([]);
      onSeatSelected([], []);
      await fetchSeats();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Gagal mereset booking");
    }
  };

  const handleSeatClick = async (seat: SeatWithBooking) => {
    if (!userId) {
      toast.error("Silakan login terlebih dahulu");
      return;
    }

    // ✅ Fix: Include 'reserved' status in isMyBooking check
    const isMyBooking = seat.booking_user_id === userId && 
                       (seat.booking_status === "reserved" || seat.booking_status === "booked");
    const isSelected = selectedSeats.includes(seat.id);
    const isConfirmed = seat.booking_payment_status === "confirmed";

    // ✅ Cek jika booking sudah confirmed (locked)
    if (isConfirmed) {
      toast.error("Kursi sudah dikonfirmasi dan tidak dapat dibatalkan");
      return;
    }

    // Jika sudah selected/booked oleh user ini (dan belum confirmed), cancel
    if (isSelected || isMyBooking) {
      await cancelBooking(seat.id);
      return;
    }

    // ✅ Fix: Check for both 'booked' and 'reserved' by others
    if (seat.booking_status === "booked" || seat.booking_status === "reserved") {
      toast.error("Kursi sudah dipesan orang lain");
      return;
    }

    // Cek maksimal 6 kursi
    if (selectedSeats.length >= 6) {
      toast.error("Maksimal 6 kursi per transaksi");
      return;
    }

    // Book seat (temporary reservation)
    try {
      // ✅ Ensure user_id is set
      if (!userId) {
        toast.error("User ID not found. Please re-login.");
        return;
      }

      // ✅ Check if seat_booking record exists
      const { data: existingBooking, error: checkError } = await supabase
        .from("seat_bookings")
        .select("id, status, user_id, expires_at")
        .eq("seat_id", seat.id)
        .eq("film_schedule_id", filmScheduleId)
        .maybeSingle();

      if (checkError) {
        console.error("Error checking seat:", checkError);
        toast.error("Gagal mengecek kursi");
        return;
      }

      console.log("Existing booking:", existingBooking);

      // If no record exists, INSERT (fallback for missing records)
      if (!existingBooking) {
        console.log("No record found, inserting new...");
        const { error: insertError } = await supabase
          .from("seat_bookings")
          .insert({
            seat_id: seat.id,
            film_schedule_id: filmScheduleId,
            user_id: userId,
            status: "reserved",
            reserved_at: new Date().toISOString(),
            expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          });

        if (insertError) {
          console.error("Error inserting:", insertError);
          toast.error("Gagal memilih kursi");
          return;
        }
      } else {
        // Record exists, UPDATE status from 'available' to 'reserved'
        console.log("Record exists, updating status...", {
          currentStatus: existingBooking.status,
          targetStatus: 'reserved'
        });

        // Check if seat is actually available (or expired reservation)
        const isExpired = existingBooking.expires_at && 
                         new Date(existingBooking.expires_at) < new Date();
        const isAvailable = existingBooking.status === 'available' || 
                           (existingBooking.status === 'reserved' && isExpired);

        if (!isAvailable) {
          // Check if reserved by current user (can re-reserve to extend time)
          if (existingBooking.status === 'reserved' && existingBooking.user_id === userId) {
            toast.error("Anda sudah mereserve kursi ini");
          } else {
            toast.error("Kursi sudah dipesan");
          }
          return;
        }

        // ✅ If expired reservation, clear old data first
        const updateData = isExpired ? {
          status: "reserved",
          user_id: userId,
          booking_id: null,
          reserved_at: new Date().toISOString(),
          booked_at: null,
          expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        } : {
          status: "reserved",
          user_id: userId,
          reserved_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        };

        const { data: updateResult, error: updateError } = await supabase
          .from("seat_bookings")
          .update(updateData)
          .eq("id", existingBooking.id)
          .select();

        if (updateError) {
          console.error("Error reserving:", updateError);
          console.error("Error details:", JSON.stringify(updateError, null, 2));
          toast.error("Gagal memilih kursi. Coba refresh halaman.");
          return;
        }

        if (!updateResult || updateResult.length === 0) {
          console.warn("No rows updated. RLS might be blocking.");
          toast.error("Tidak bisa memilih kursi. Silakan login ulang.");
          return;
        }

        console.log("Update successful:", updateResult);
      }

      const newSelected = [...selectedSeats, seat.id];
      setSelectedSeats(newSelected);
      updateParentSelection(newSelected);
      toast.success("Kursi berhasil dipilih");
      await fetchSeats();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Gagal memilih kursi");
    }
  };

  const updateParentSelection = useCallback((seatIds: string[]) => {
    const seatNumbers = seats
      .filter((s) => seatIds.includes(s.id))
      .map((s) => s.seat_number);
    onSeatSelected(seatIds, seatNumbers);
  }, [seats, onSeatSelected]);

  const getSeatStatus = (seat: SeatWithBooking): string => {
    if (!seat.booking_status) return "unavailable";

    const isMyBooking = seat.booking_user_id === userId;
    
    // ✅ Check if reservation expired
    const isExpired = seat.expires_at && new Date(seat.expires_at) < new Date();
    
    // ✅ Check payment status - jika confirmed, locked (tidak bisa di-cancel)
    const isConfirmed = seat.booking_payment_status === "confirmed";

    // ✅ Fix: Handle 'reserved' status properly, treat expired as available
    if (seat.booking_status === "reserved") {
      if (isExpired) return "available"; // Expired reservations are available
      if (isMyBooking) return "my-reserved";
      return "reserved"; // Reserved by others
    }
    if (seat.booking_status === "booked" && isMyBooking && !isConfirmed) return "my-booked";
    if (seat.booking_status === "booked") return "booked"; // Locked jika confirmed atau milik orang lain
    if (seat.booking_status === "available") return "available";

    return "unavailable";
  };

  const getSeatColor = (seat: SeatWithBooking): string => {
    const status = getSeatStatus(seat);
    const isSelected = selectedSeats.includes(seat.id);

    // ✅ Fix: Handle my-reserved and my-booked as selectable/cancellable
    if (isSelected || status === "my-reserved" || status === "my-booked") {
      return "bg-purple-600 text-white border-purple-400";
    }

    switch (status) {
      case "available":
        if (seat.seat_type === "vip")
          return "bg-yellow-500/20 text-yellow-400 border-yellow-500/50 hover:bg-yellow-500/30";
        if (seat.seat_type === "premium")
          return "bg-purple-500/20 text-purple-400 border-purple-500/50 hover:bg-purple-500/30";
        return "bg-slate-700 text-slate-300 border-slate-600 hover:bg-slate-600";
      case "reserved":
        // ✅ Reserved by others - show as temporarily unavailable (orange/yellow)
        return "bg-orange-500/30 text-orange-400 border-orange-500/50 cursor-not-allowed";
      case "booked":
        return "bg-red-500/30 text-red-400 border-red-500/50 cursor-not-allowed";
      default:
        return "bg-slate-800/50 text-slate-600 border-slate-700 cursor-not-allowed";
    }
  };

  // ✅ Group seats by row - useMemo untuk optimasi
  const groupedSeats = useMemo(() => {
    return seats.reduce((acc, seat) => {
      const row = seat.seat_number.charAt(0);
      if (!acc[row]) acc[row] = [];
      acc[row].push(seat);
      return acc;
    }, {} as Record<string, SeatWithBooking[]>);
  }, [seats]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Memuat kursi...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Screen */}
      <div className="flex flex-col items-center mb-6 sm:mb-8">
        <div className="w-full max-w-3xl h-1.5 sm:h-2 bg-gradient-to-r from-transparent via-purple-500 to-transparent rounded-full mb-2"></div>
        <p className="text-slate-400 text-xs sm:text-sm">Layar</p>
      </div>

      {/* Legend - Scroll horizontal di mobile */}
      <div className="overflow-x-auto pb-2 mb-4 sm:mb-6">
        <div className="flex gap-3 sm:gap-4 justify-start sm:justify-center min-w-max sm:min-w-0 px-2 sm:px-0">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-slate-700 border-2 border-slate-600 rounded"></div>
            <span className="text-xs sm:text-sm text-slate-300 whitespace-nowrap">Available</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-purple-600 border-2 border-purple-400 rounded"></div>
            <span className="text-xs sm:text-sm text-slate-300 whitespace-nowrap">Selected</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-orange-500/30 border-2 border-orange-500/50 rounded"></div>
            <span className="text-xs sm:text-sm text-slate-300 whitespace-nowrap">Reserved</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-red-500/30 border-2 border-red-500/50 rounded"></div>
            <span className="text-xs sm:text-sm text-slate-300 whitespace-nowrap">Booked</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-yellow-500/20 border-2 border-yellow-500/50 rounded"></div>
            <span className="text-xs sm:text-sm text-slate-300 whitespace-nowrap">VIP</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-purple-500/20 border-2 border-purple-500/50 rounded"></div>
            <span className="text-xs sm:text-sm text-slate-300 whitespace-nowrap">Premium</span>
          </div>
        </div>
      </div>

      {/* Seats Grid - Scroll horizontal di mobile jika banyak kursi */}
      <div className="overflow-x-auto pb-4">
        <div className="space-y-2 sm:space-y-3 min-w-max sm:min-w-0">
          {Object.keys(groupedSeats)
            .sort()
            .map((row) => (
              <div key={row} className="flex items-center justify-center gap-1.5 sm:gap-2">
                {/* Row Label */}
                <div className="w-6 sm:w-8 text-center text-slate-400 text-xs sm:text-sm font-semibold flex-shrink-0">
                  {row}
                </div>

                {/* Seats */}
                <div className="flex gap-1 sm:gap-2">
                  {groupedSeats[row]
                    .sort((a, b) => a.seat_number.localeCompare(b.seat_number))
                    .map((seat) => {
                      const status = getSeatStatus(seat);
                      const isMyBooking = status === "my-reserved" || status === "my-booked";
                      const isReservedByOthers = status === "reserved";
                      const isBooked = status === "booked";
                      const isDisabled = isBooked || isReservedByOthers;

                      return (
                        <button
                          key={seat.id}
                          onClick={() => handleSeatClick(seat)}
                          disabled={isDisabled}
                          className={`
                            relative w-8 h-8 sm:w-10 sm:h-10 rounded border-2 transition-all
                            ${getSeatColor(seat)}
                            ${isDisabled ? "cursor-not-allowed" : "cursor-pointer"}
                          `}
                          title={`${seat.seat_number} - ${seat.seat_type} - ${status}`}
                        >
                          <Armchair className="w-4 h-4 sm:w-5 sm:h-5 mx-auto" />

                          {/* Status Icon */}
                          {isBooked && (
                            <X className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 w-3 h-3 sm:w-4 sm:h-4 text-red-400" />
                          )}
                          {isReservedByOthers && (
                            <X className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 w-3 h-3 sm:w-4 sm:h-4 text-orange-400" />
                          )}
                          {(selectedSeats.includes(seat.id) || isMyBooking) && (
                            <Check className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 w-3 h-3 sm:w-4 sm:h-4 text-white bg-purple-600 rounded-full p-0.5" />
                          )}
                        </button>
                      );
                    })}
                </div>

                {/* Row Label (right side) */}
                <div className="w-6 sm:w-8 text-center text-slate-400 text-xs sm:text-sm font-semibold flex-shrink-0">
                  {row}
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Selected Seats Info */}
      {selectedSeats.length > 0 && (
        <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-purple-600/20 border border-purple-500/50 rounded-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex-1">
              <p className="text-white font-semibold text-sm sm:text-base">
                {selectedSeats.length} Kursi Dipilih
              </p>
              <p className="text-xs sm:text-sm text-purple-300 mt-1">
                {seats
                  .filter((s) => selectedSeats.includes(s.id))
                  .map((s) => s.seat_number)
                  .join(", ")}
              </p>
            </div>
            <button
              onClick={handleResetAll}
              className="w-full sm:w-auto px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm sm:text-base rounded-lg transition cursor-pointer"
            >
              Reset Semua
            </button>
          </div>
        </div>
      )}
    </div>
  );
}