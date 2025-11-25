"use client";

import { useState, useEffect, use, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import SeatBookingComponent from "@/components/SeatSelector";
import BookingSummary from "@/components/BookingSummary";
import { BookingPageSkeleton } from "@/components/SkeletonLoading";
import supabase from "@/lib/supabaseClient";
import { useAuthStore } from "@/lib/store";
import toast from "react-hot-toast";

interface Schedule {
  id: string;
  start_time: string;
  end_time: string;
  studio_number: number;
  available_seats: number;
  branches: {
    name: string;
    location: string;
  };
  films: {
    id: string;
    title: string;
    image_url: string;
    price: number;
  };
}

export default function BookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { user } = useAuthStore();
  const { id } = use(params);

  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [selectedSeatNumbers, setSelectedSeatNumbers] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasInitialized = useRef(false);

  useEffect(() => {
    // Prevent double fetch
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const fetchSchedule = async () => {
      if (!user) {
        toast.error("Please login to book tickets");
        router.push("/login");
        return;
      }

      if (!id || id === "undefined" || id === "null") {
        toast.error("Invalid schedule ID");
        router.push("/");
        return;
      }

      try {
        setIsLoading(true);

        const { data: scheduleData, error: scheduleError } = await supabase
          .from("film_schedules")
          .select(
            `
            *,
            films!inner (id, title, image_url, price),
            branches!inner (name, location)
          `
          )
          .eq("id", id)
          .maybeSingle();

        if (scheduleError) {
          console.error("Schedule fetch error:", scheduleError);
          throw new Error("Failed to fetch schedule data");
        }

        if (!scheduleData) {
          throw new Error("Schedule not found");
        }

        if (!scheduleData.films || !scheduleData.branches) {
          throw new Error("Invalid schedule data");
        }

        setSchedule(scheduleData);
      } catch (error: any) {
        console.error("Booking page error:", error);
        toast.error(error.message || "Failed to load booking page");
        setTimeout(() => router.push("/"), 2000);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSchedule();
  }, [id, user, router]);

  const handleConfirmBooking = async () => {
    if (!user || !schedule) return;

    if (selectedSeats.length === 0) {
      toast.error("Please select at least one seat");
      return;
    }

    setIsSubmitting(true);

    try {
      const bookingCode = `BKG-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 6)
        .toUpperCase()}`;

      const { data: userProfile } = await supabase
        .from("users")
        .select("name, email, phone")
        .eq("id", user.id)
        .single();

      const { data: bookingData, error: bookingError } = await supabase
        .from("bookings")
        .insert({
          booking_code: bookingCode,
          user_id: user.id,
          film_schedule_id: schedule.id,
          seats: selectedSeats,
          seat_numbers: selectedSeatNumbers,
          total_seats: selectedSeats.length,
          total_price: selectedSeats.length * schedule.films.price,
          payment_status: "confirmed",
          payment_method: "credit_card",
          payment_date: new Date().toISOString(),
          booking_date: new Date().toISOString(),
          user_name: userProfile?.name || user.email?.split('@')[0] || 'Unknown',
          user_email: userProfile?.email || user.email || '',
          user_phone: userProfile?.phone || null,
          film_title: schedule.films.title,
          film_image_url: schedule.films.image_url,
        })
        .select()
        .single();

      if (bookingError) throw bookingError;

      const { error: seatBookingsError } = await supabase
        .from("seat_bookings")
        .update({
          status: "booked",
          booking_id: bookingData.id,
          booked_at: new Date().toISOString(),
        })
        .in("seat_id", selectedSeats)
        .eq("film_schedule_id", schedule.id);

      if (seatBookingsError) throw seatBookingsError;

      const { error: scheduleUpdateError } = await supabase
        .from("film_schedules")
        .update({
          available_seats: schedule.available_seats - selectedSeats.length
        })
        .eq("id", schedule.id);

      if (scheduleUpdateError) {
        console.error("Schedule update error:", scheduleUpdateError);
      }

      toast.success("Booking successful!");
      router.push("/bookings");
    } catch (error: any) {
      console.error("Booking error:", error);
      toast.error(error.message || "Booking failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <BookingPageSkeleton />;
  }

  if (!schedule) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar />

      <div className="pt-20 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back</span>
          </button>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 sm:mb-8"
          >
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
              Select Your Seats
            </h1>
            <p className="text-sm sm:text-base text-slate-400">
              Choose your preferred seats for the movie
            </p>
          </motion.div>

          <div className="grid lg:grid-cols-3 gap-6 sm:gap-8">
            <div className="lg:col-span-2">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-slate-700/50"
              >
                <SeatBookingComponent
                  filmScheduleId={id}
                  onSeatSelected={(seatIds, seatNumbers) => {
                    setSelectedSeats(seatIds);
                    setSelectedSeatNumbers(seatNumbers);
                  }}
                />
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:col-span-1"
            >
              <BookingSummary
                film={schedule.films}
                schedule={schedule}
                selectedSeats={selectedSeatNumbers}
                onConfirm={handleConfirmBooking}
                isLoading={isSubmitting}
              />
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}