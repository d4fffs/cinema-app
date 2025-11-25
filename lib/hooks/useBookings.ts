import { useState, useEffect, useCallback } from 'react';
import supabase from '@/lib/supabaseClient';
import toast from 'react-hot-toast';

export interface BookingData {
    id: string;
    booking_code: string;
    seats: string[];
    seat_numbers?: string[];
    total_price: number;
    total_seats: number;
    payment_status: string;
    booking_date: string;
    qr_code?: string | null;
    status?: 'upcoming' | 'completed' | 'cancelled';
    created_at: string;
    film_schedules: {
        start_time: string;
        end_time: string;
        studio_number: number;
        films: {
            id: string;
            title: string;
            image_url: string;
            duration: number;
            rating: string;
        };
        branches: {
            name: string;
            location: string;
        };
    };
}

export interface BookingStats {
    totalBookings: number;
    upcomingBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    totalSpent: number;
}

export function useBookings(userId: string | undefined) {
    const [bookings, setBookings] = useState<BookingData[]>([]);
    const [filteredBookings, setFilteredBookings] = useState<BookingData[]>([]);
    const [stats, setStats] = useState<BookingStats>({
        totalBookings: 0,
        upcomingBookings: 0,
        completedBookings: 0,
        cancelledBookings: 0,
        totalSpent: 0,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState<'all' | 'upcoming' | 'completed' | 'cancelled'>('all');

    const fetchBookings = useCallback(async () => {
        if (!userId) return;

        try {
            setIsLoading(true);

            const { data, error } = await supabase
                .from('bookings')
                .select(`
          *,
          film_schedules (
            start_time,
            end_time,
            studio_number,
            films (id, title, image_url, duration, rating),
            branches (name, location)
          )
        `)
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Calculate booking status based on schedule time
            const now = new Date();
            const bookingsWithStatus = (data || []).map(booking => {
                const scheduleTime = new Date(booking.film_schedules.start_time);
                const endTime = new Date(booking.film_schedules.end_time);

                let status: 'upcoming' | 'completed' | 'cancelled' = 'upcoming';

                if (booking.payment_status === 'cancelled') {
                    status = 'cancelled';
                } else if (now > endTime) {
                    status = 'completed';
                } else if (now < scheduleTime) {
                    status = 'upcoming';
                }

                return { ...booking, status };
            });

            setBookings(bookingsWithStatus);
            setFilteredBookings(bookingsWithStatus);

            // Calculate stats
            const totalBookings = bookingsWithStatus.length;
            const upcomingBookings = bookingsWithStatus.filter(b => b.status === 'upcoming').length;
            const completedBookings = bookingsWithStatus.filter(b => b.status === 'completed').length;
            const cancelledBookings = bookingsWithStatus.filter(b => b.status === 'cancelled').length;
            const totalSpent = bookingsWithStatus
                .filter(b => b.status !== 'cancelled')
                .reduce((sum, b) => sum + b.total_price, 0);

            setStats({
                totalBookings,
                upcomingBookings,
                completedBookings,
                cancelledBookings,
                totalSpent,
            });

        } catch (error: any) {
            console.error('Error fetching bookings:', error);
            toast.error('Failed to load bookings');
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        fetchBookings();

        // Subscribe to real-time changes
        if (!userId) return;

        const subscription = supabase
            .channel('bookings_changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'bookings',
                    filter: `user_id=eq.${userId}`,
                },
                () => {
                    console.log('Booking change detected, refreshing...');
                    fetchBookings();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, [userId, fetchBookings]);

    const filterBookings = useCallback((filter: 'all' | 'upcoming' | 'completed' | 'cancelled') => {
        setActiveFilter(filter);

        if (filter === 'all') {
            setFilteredBookings(bookings);
        } else {
            setFilteredBookings(bookings.filter(b => b.status === filter));
        }
    }, [bookings]);

    return {
        bookings: filteredBookings,
        allBookings: bookings,
        stats,
        isLoading,
        activeFilter,
        filterBookings,
        refetch: fetchBookings,
    };
}
