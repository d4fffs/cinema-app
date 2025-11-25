'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, DollarSign } from 'lucide-react';
import supabase from '@/lib/supabaseClient';
import { formatCurrency } from '@/utils/formatCurrency';

interface MonthlyRevenue {
  month: string;
  revenue: number;
  bookings: number;
}

export default function RevenueChart() {
  const [monthlyData, setMonthlyData] = useState<MonthlyRevenue[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchRevenueData();
  }, []);

  const fetchRevenueData = async () => {
    try {
      setIsLoading(true);

      // Get bookings from the last 12 months
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 12);

      const { data, error } = await supabase
        .from('bookings')
        .select('total_price, created_at, payment_status')
        .eq('payment_status', 'confirmed')
        .gte('created_at', startDate.toISOString());

      if (error) throw error;

      // Group by month
      const monthlyMap = new Map<string, { revenue: number; bookings: number }>();
      
      // Initialize last 12 months
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const now = new Date();
      
      for (let i = 11; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthKey = `${months[date.getMonth()]} ${date.getFullYear()}`;
        monthlyMap.set(monthKey, { revenue: 0, bookings: 0 });
      }

      // Aggregate data
      data?.forEach((booking) => {
        const date = new Date(booking.created_at);
        const monthKey = `${months[date.getMonth()]} ${date.getFullYear()}`;
        
        if (monthlyMap.has(monthKey)) {
          const current = monthlyMap.get(monthKey)!;
          monthlyMap.set(monthKey, {
            revenue: current.revenue + booking.total_price,
            bookings: current.bookings + 1
          });
        }
      });

      // Convert to array
      const result = Array.from(monthlyMap.entries()).map(([month, data]) => ({
        month,
        revenue: data.revenue,
        bookings: data.bookings
      }));

      setMonthlyData(result);
    } catch (error: any) {
      console.error('Error fetching revenue data:', error?.message || error);
      // Set empty array on error to prevent UI break
      setMonthlyData([]);
    } finally {
      setIsLoading(false);
    }
  };

  const maxRevenue = Math.max(...monthlyData.map(d => d.revenue), 1);
  const totalRevenue = monthlyData.reduce((sum, d) => sum + d.revenue, 0);
  const totalBookings = monthlyData.reduce((sum, d) => sum + d.bookings, 0);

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
          <h3 className="text-lg font-bold text-white mb-1">Revenue Overview</h3>
          <p className="text-sm text-slate-400">Last 12 months revenue</p>
        </div>
        <div className="p-2 bg-green-600/20 rounded-lg">
          <DollarSign className="w-5 h-5 text-green-400" />
        </div>
      </div>

      {/* Bar Chart */}
      <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
        {monthlyData.map((item, index) => {
          const percentage = (item.revenue / maxRevenue) * 100;
          return (
            <div key={index} className="flex items-center gap-3">
              <span className="text-xs text-slate-400 w-20 truncate">{item.month}</span>
              <div className="flex-1 bg-slate-700/50 rounded-full h-6 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-600 to-emerald-600 rounded-full flex items-center justify-end px-2 transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                >
                  {percentage > 15 && (
                    <span className="text-xs text-white font-semibold">
                      {formatCurrency(item.revenue)}
                    </span>
                  )}
                </div>
              </div>
              {percentage <= 15 && item.revenue > 0 && (
                <span className="text-xs text-slate-400 w-24">
                  {formatCurrency(item.revenue)}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Summary */}
      <div className="mt-6 pt-4 border-t border-slate-700">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-slate-400 text-sm">Total Revenue</span>
            <p className="text-white font-bold text-lg">{formatCurrency(totalRevenue)}</p>
          </div>
          <div>
            <span className="text-slate-400 text-sm">Total Bookings</span>
            <p className="text-white font-bold text-lg">{totalBookings}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
