import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '@supabase/supabase-js';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  avatar_url: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

// ✅ Gunakan persist agar data tersimpan di localStorage
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      profile: null,
      isLoading: true,
      setUser: (user) => set({ user }),
      setProfile: (profile) => set({ profile }),
      setLoading: (isLoading) => set({ isLoading }),
      logout: () => set({ user: null, profile: null }),
    }),
    {
      name: 'auth-storage', // nama key di localStorage
    }
  )
);

// Booking store
interface BookingState {
  selectedSeats: string[];
  scheduleId: string | null;
  filmId: string | null;
  totalPrice: number;
  addSeat: (seat: string) => void;
  removeSeat: (seat: string) => void;
  setSchedule: (scheduleId: string, filmId: string) => void;
  setTotalPrice: (price: number) => void;
  clearBooking: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  selectedSeats: [],
  scheduleId: null,
  filmId: null,
  totalPrice: 0,
  addSeat: (seat) =>
    set((state) => ({
      selectedSeats: [...state.selectedSeats, seat],
    })),
  removeSeat: (seat) =>
    set((state) => ({
      selectedSeats: state.selectedSeats.filter((s) => s !== seat),
    })),
  setSchedule: (scheduleId, filmId) => set({ scheduleId, filmId }),
  setTotalPrice: (totalPrice) => set({ totalPrice }),
  clearBooking: () =>
    set({
      selectedSeats: [],
      scheduleId: null,
      filmId: null,
      totalPrice: 0,
    }),
}));