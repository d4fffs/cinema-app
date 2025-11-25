'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, Calendar } from 'lucide-react';
import supabase from '@/lib/supabaseClient';

interface DailyBooking {
  date: string;
  bookings: number;
  confirmed: number;
  pending: number;
  cancelled: number;
}

export default function BookingTrendsChart() {
  const [dailyData, setDailyData] = useState<DailyBooking[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchBookingTrends();
  }, []);

  const fetchBookingTrends = async () => {
    try {
      setIsLoading(true);

      // Get bookings from the last 30 days
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);

      const { data, error } = await supabase
        .from('bookings')
        .select('created_at, payment_status')
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Group by date
      const dateMap = new Map<string, DailyBooking>();

      // Initialize last 30 days
      for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateKey = date.toISOString().split('T')[0];
        dateMap.set(dateKey, {
          date: dateKey,
          bookings: 0,
          confirmed: 0,
          pending: 0,
          cancelled: 0
        });
      }

      // Aggregate data
      data?.forEach((booking: any) => {
        const dateKey = booking.created_at.split('T')[0];
        
        if (dateMap.has(dateKey)) {
          const current = dateMap.get(dateKey)!;
          current.bookings++;
          
          if (booking.payment_status === 'confirmed' || booking.payment_status === 'paid') {
            current.confirmed++;
          } else if (booking.payment_status === 'pending') {
            current.pending++;
          } else if (booking.payment_status === 'cancelled' || booking.payment_status === 'refunded') {
            current.cancelled++;
          }
        }
      });

      const result = Array.from(dateMap.values());
      setDailyData(result);
    } catch (error: any) {
      console.error('Error fetching booking trends:', error?.message || error);
      // Set empty array on error to prevent UI break
      setDailyData([]);
    } finally {
      setIsLoading(false);
    }
  };

  const maxBookings = Math.max(...dailyData.map(d => d.bookings), 1);
  const totalBookings = dailyData.reduce((sum, d) => sum + d.bookings, 0);
  const totalConfirmed = dailyData.reduce((sum, d) => sum + d.confirmed, 0);

  if (isLoading) {
    return (
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-slate-700 border-t-purple-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-white mb-1">Booking Trends</h3>
          <p className="text-sm text-slate-400">Last 30 days activity</p>
        </div>
        <div className="p-2 bg-blue-600/20 rounded-lg">
          <TrendingUp className="w-5 h-5 text-blue-400" />
        </div>
      </div>

      {/* Line Chart Representation */}
      <div className="space-y-1 max-h-64 overflow-y-auto custom-scrollbar">
        {dailyData.map((item, index) => {
          const percentage = (item.bookings / maxBookings) * 100;
          const date = new Date(item.date);
          const dateLabel = `${date.getDate()}/${date.getMonth() + 1}`;
          
          return (
            <div key={index} className="flex items-center gap-3">
              <span className="text-xs text-slate-400 w-12">{dateLabel}</span>
              <div className="flex-1 bg-slate-700/50 rounded-full h-4 overflow-hidden">
                <div className="h-full flex">
                  {item.confirmed > 0 && (
                    <div
                      className="h-full bg-green-600 transition-all duration-300"
                      style={{ width: `${(item.confirmed / item.bookings) * percentage}%` }}
                      title={`Confirmed: ${item.confirmed}`}
                    />
                  )}
                  {item.pending > 0 && (
                    <div
                      className="h-full bg-yellow-600 transition-all duration-300"
                      style={{ width: `${(item.pending / item.bookings) * percentage}%` }}
                      title={`Pending: ${item.pending}`}
                    />
                  )}
                  {item.cancelled > 0 && (
                    <div
                      className="h-full bg-red-600 transition-all duration-300"
                      style={{ width: `${(item.cancelled / item.bookings) * percentage}%` }}
                      title={`Cancelled: ${item.cancelled}`}
                    />
                  )}
                </div>
              </div>
              <span className="text-xs text-slate-400 w-8 text-right">{item.bookings}</span>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-slate-700">
        <div className="flex items-center justify-between text-sm mb-3">
          <span className="text-slate-400">Total Bookings</span>
          <span className="text-white font-semibold">{totalBookings}</span>
        </div>
        
        <div className="grid grid-cols-3 gap-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-600 rounded-full"></div>
            <span className="text-xs text-slate-400">Confirmed: {totalConfirmed}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-600 rounded-full"></div>
            <span className="text-xs text-slate-400">
              Pending: {dailyData.reduce((sum, d) => sum + d.pending, 0)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-600 rounded-full"></div>
            <span className="text-xs text-slate-400">
              Cancelled: {dailyData.reduce((sum, d) => sum + d.cancelled, 0)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
