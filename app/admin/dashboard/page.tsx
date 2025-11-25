'use client';

import { useState, useEffect } from 'react';
import { Film, Users, Ticket, TrendingUp, Calendar, MapPin, RefreshCw, DollarSign, Building2, Armchair, Play, Pause } from 'lucide-react';
import RevenueChart from '@/components/RevenueChart';
import BookingTrendsChart from '@/components/BookingTrendsChart';
import TopFilmsTable from '@/components/TopFilmsTable';
import supabase from '@/lib/supabaseClient';
import { formatCurrency } from '@/utils/formatCurrency';
import toast from 'react-hot-toast';
import { checkAuthAndRole } from '@/lib/checkAuth';

interface Stats {
  totalFilms: number;
  activeFilms: number;
  totalBookings: number;
  totalRevenue: number;
  totalUsers: number;
  totalBranches: number;
  totalSeats: number;
  totalSchedules: number;
  todayBookings: number;
  todayRevenue: number;
  confirmedBookings: number;
  pendingBookings: number;
}

interface RecentBooking {
  id: string;
  booking_code: string;
  seat_numbers: string[];
  total_price: number;
  payment_status: string;
  created_at: string;
  user_name: string;
  user_email: string;
  film_title: string;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({
    totalFilms: 0,
    activeFilms: 0,
    totalBookings: 0,
    totalRevenue: 0,
    totalUsers: 0,
    totalBranches: 0,
    totalSeats: 0,
    totalSchedules: 0,
    todayBookings: 0,
    todayRevenue: 0,
    confirmedBookings: 0,
    pendingBookings: 0,
  });
  const [recentBookings, setRecentBookings] = useState<RecentBooking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [periodFilter, setPeriodFilter] = useState<'today' | 'week' | 'month' | 'all'>('all');

  useEffect(() => {
    checkAuthAndRole();
    fetchDashboardData();
  }, []);

  // Auto-refresh effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (autoRefresh) {
      console.log('🔄 Auto-refresh enabled');
      interval = setInterval(() => {
        console.log('🔄 Auto-refreshing dashboard...', new Date().toLocaleTimeString());
        fetchDashboardData(true);
      }, 5000); // 5 seconds
    } else {
      console.log('⏸️ Auto-refresh disabled');
    }

    return () => {
      if (interval) {
        console.log('🛑 Clearing auto-refresh interval');
        clearInterval(interval);
      }
    };
  }, [autoRefresh]);

  // Refetch when period filter changes
  useEffect(() => {
    if (!isLoading) {
      console.log('🔍 Period filter changed to:', periodFilter);
      fetchDashboardData(true);
    }
  }, [periodFilter]);

  const getDateRange = () => {
    const now = new Date();
    let startDate = new Date();

    switch (periodFilter) {
      case 'today':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'all':
        startDate = new Date('2000-01-01'); // Very old date for "all time"
        break;
    }

    return startDate.toISOString();
  };

  const fetchDashboardData = async (showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const startDate = getDateRange();
      console.log('📊 Fetching dashboard data, period:', periodFilter, 'start date:', startDate);

      // Parallel fetch for better performance
      const [
        filmsResult,
        activeFilmsResult,
        bookingsResult,
        usersResult,
        branchesResult,
        seatsResult,
        schedulesResult,
        recentResult
      ] = await Promise.all([
        // Total films
        supabase.from('films').select('*', { count: 'exact', head: true }),
        
        // Active films
        supabase.from('films').select('*', { count: 'exact', head: true }).eq('is_active', true),
        
        // Bookings with date filter
        supabase.from('bookings').select('total_price, payment_status, created_at').gte('created_at', startDate),
        
        // Total users (all roles)
        supabase.from('users').select('*', { count: 'exact', head: true }),
        
        // Total branches
        supabase.from('branches').select('*', { count: 'exact', head: true }),
        
        // Total seats
        supabase.from('seats').select('*', { count: 'exact', head: true }),
        
        // Total schedules
        supabase.from('film_schedules').select('*', { count: 'exact', head: true }),
        
        // Recent bookings - use snapshot columns (no joins needed)
        supabase
          .from('bookings')
          .select('id, booking_code, seat_numbers, total_price, payment_status, created_at, user_name, user_email, film_title')
          .order('created_at', { ascending: false })
          .limit(10)
      ]);

      // Process bookings data
      const bookingsData = bookingsResult.data || [];
      const confirmedBookings = bookingsData.filter(b => b.payment_status === 'confirmed');
      const pendingBookings = bookingsData.filter(b => b.payment_status === 'pending');
      const totalRevenue = confirmedBookings.reduce((sum, b) => sum + b.total_price, 0);

      // Today's bookings
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayBookings = bookingsData.filter(b => {
        const bookingDate = new Date(b.created_at);
        bookingDate.setHours(0, 0, 0, 0);
        return bookingDate.getTime() === today.getTime();
      });
      const todayRevenue = todayBookings
        .filter(b => b.payment_status === 'confirmed')
        .reduce((sum, b) => sum + b.total_price, 0);

      const newStats = {
        totalFilms: filmsResult.count || 0,
        activeFilms: activeFilmsResult.count || 0,
        totalBookings: bookingsData.length,
        totalRevenue,
        totalUsers: usersResult.count || 0,
        totalBranches: branchesResult.count || 0,
        totalSeats: seatsResult.count || 0,
        totalSchedules: schedulesResult.count || 0,
        todayBookings: todayBookings.length,
        todayRevenue,
        confirmedBookings: confirmedBookings.length,
        pendingBookings: pendingBookings.length,
      };

      console.log('✅ Dashboard data fetched:', {
        bookings: newStats.totalBookings,
        confirmed: newStats.confirmedBookings,
        pending: newStats.pendingBookings,
        revenue: newStats.totalRevenue,
        today: newStats.todayBookings,
        recentCount: recentResult.data?.length || 0
      });

      // Debug: Log payment status distribution
      const statusDistribution = bookingsData.reduce((acc: any, b: any) => {
        acc[b.payment_status] = (acc[b.payment_status] || 0) + 1;
        return acc;
      }, {});
      console.log('📊 Payment status distribution:', statusDistribution);

      // Debug: Log users count
      console.log('👥 Total users count:', usersResult.count);
      if (usersResult.error) {
        console.error('❌ Users query error:', usersResult.error);
      }

      // Debug: Log recent bookings
      console.log('📋 Recent bookings fetched:', recentResult.data?.length || 0);
      if (recentResult.error) {
        console.error('❌ Recent bookings error:', {
          message: recentResult.error.message,
          details: recentResult.error.details,
          hint: recentResult.error.hint,
          code: recentResult.error.code
        });
      }

      // Debug: Log sample booking data
      if (recentResult.data && recentResult.data.length > 0) {
        console.log('📋 Sample booking data:', {
          booking_id: recentResult.data[0].id,
          user_name: recentResult.data[0].user_name,
          user_email: recentResult.data[0].user_email,
          film_title: recentResult.data[0].film_title,
          has_user_name: !!recentResult.data[0].user_name,
          has_user_email: !!recentResult.data[0].user_email,
          has_film_title: !!recentResult.data[0].film_title
        });
      }

      setStats(newStats);
      setRecentBookings(recentResult.data || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    await fetchDashboardData(true);
    toast.success('Dashboard refreshed');
  };

  const toggleAutoRefresh = () => {
    const newState = !autoRefresh;
    setAutoRefresh(newState);
    if (newState) {
      toast.success('Auto-refresh enabled (5s interval)');
      // Immediate refresh when enabled
      fetchDashboardData(true);
    } else {
      toast('Auto-refresh disabled');
    }
  };

  const getPeriodLabel = () => {
    switch (periodFilter) {
      case 'today':
        return 'Today';
      case 'week':
        return 'Last 7 Days';
      case 'month':
        return 'Last 30 Days';
      case 'all':
        return 'All Time';
    }
  };

  const mainStatCards = [
    {
      title: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue),
      subtitle: `Today: ${formatCurrency(stats.todayRevenue)}`,
      icon: DollarSign,
      color: 'from-green-500 to-emerald-600',
      bgColor: 'bg-green-500/10',
      iconColor: 'text-green-400'
    },
    {
      title: 'Total Bookings',
      value: stats.totalBookings,
      subtitle: `Confirmed: ${stats.confirmedBookings}`,
      icon: Ticket,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-500/10',
      iconColor: 'text-blue-400'
    },
    {
      title: 'Active Films',
      value: `${stats.activeFilms}/${stats.totalFilms}`,
      subtitle: `Total films in system`,
      icon: Film,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-500/10',
      iconColor: 'text-purple-400'
    },
    {
      title: 'Total Users',
      value: stats.totalUsers,
      subtitle: `Registered customers`,
      icon: Users,
      color: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-500/10',
      iconColor: 'text-pink-400'
    },
  ];

  const secondaryStatCards = [
    {
      title: 'Branches',
      value: stats.totalBranches,
      icon: Building2,
      iconColor: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
    },
    {
      title: 'Total Seats',
      value: stats.totalSeats,
      icon: Armchair,
      iconColor: 'text-orange-400',
      bgColor: 'bg-orange-500/10',
    },
    {
      title: 'Schedules',
      value: stats.totalSchedules,
      icon: Calendar,
      iconColor: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
    },
    {
      title: 'Today Bookings',
      value: stats.todayBookings,
      icon: TrendingUp,
      iconColor: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10',
    },
  ];

  const getStatusColor = (paymentStatus: string) => {
    switch (paymentStatus) {
      case 'confirmed':
      case 'paid':
        return 'bg-green-500/20 text-green-400';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'cancelled':
      case 'refunded':
        return 'bg-red-500/20 text-red-400';
      default:
        return 'bg-slate-500/20 text-slate-400';
    }
  };

  return (
    <div className="w-full">
      <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white">Dashboard</h1>
              <p className="text-slate-400 mt-1">
                Overview of your cinema operations - <span className="text-purple-400 font-semibold">{getPeriodLabel()}</span>
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              {/* Period Filter */}
              <div className="flex gap-2">
                <button
                  onClick={() => setPeriodFilter('today')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                    periodFilter === 'today'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  Today
                </button>
                <button
                  onClick={() => setPeriodFilter('week')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                    periodFilter === 'week'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  Week
                </button>
                <button
                  onClick={() => setPeriodFilter('month')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                    periodFilter === 'month'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  Month
                </button>
                <button
                  onClick={() => setPeriodFilter('all')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                    periodFilter === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  All Time
                </button>
              </div>

              {/* Divider */}
              <div className="h-8 w-px bg-slate-700"></div>

              {/* Auto-Refresh Toggle */}
              <button
                onClick={toggleAutoRefresh}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${
                  autoRefresh
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-slate-700 hover:bg-slate-600 text-white'
                }`}
              >
                {autoRefresh ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span className="hidden sm:inline">Auto (5s)</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span className="hidden sm:inline">Auto Off</span>
                  </>
                )}
              </button>

              {/* Manual Refresh */}
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                <div className="text-white">Loading dashboard...</div>
              </div>
            </div>
          ) : (
            <>
              {/* Main Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                {mainStatCards.map((stat, index) => (
                  <div
                    key={index}
                    className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50 hover:border-slate-600/50 transition"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                        <stat.icon className={`w-6 h-6 ${stat.iconColor}`} />
                      </div>
                    </div>
                    <h3 className="text-slate-400 text-sm mb-1">{stat.title}</h3>
                    <p className="text-2xl font-bold text-white mb-1">{stat.value}</p>
                    <p className="text-xs text-slate-500">{stat.subtitle}</p>
                  </div>
                ))}
              </div>

              {/* Secondary Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {secondaryStatCards.map((stat, index) => (
                  <div
                    key={index}
                    className="bg-slate-800/30 backdrop-blur-sm rounded-lg p-4 border border-slate-700/30"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                        <stat.icon className={`w-5 h-5 ${stat.iconColor}`} />
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs">{stat.title}</p>
                        <p className="text-white font-bold text-lg">{stat.value}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <BookingTrendsChart />
                <RevenueChart />
              </div>

              {/* Top Films Table */}
              <div className="mb-8">
                <TopFilmsTable />
              </div>

              {/* Recent Bookings */}
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50">
                <h2 className="text-xl font-bold text-white mb-6">Recent Bookings</h2>
                
                {recentBookings.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    No bookings yet
                  </div>
                ) : (
                  <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-700">
                          <th className="text-left py-3 px-4 text-slate-400 font-semibold">Customer</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-semibold">Film</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-semibold">Seats</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-semibold">Total</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentBookings.map((booking) => {
                          return (
                            <tr key={booking.id} className="border-b border-slate-700/50">
                              <td className="py-4 px-4">
                                <div>
                                  <p className="text-white font-semibold">{booking.user_name || 'Unknown User'}</p>
                                  <p className="text-sm text-slate-400">{booking.user_email || '-'}</p>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-white">
                                {booking.film_title || 'Unknown Film'}
                              </td>
                              <td className="py-4 px-4 text-slate-300">
                                {booking.seat_numbers?.join(', ') || '-'}
                              </td>
                              <td className="py-4 px-4 text-white font-semibold">
                                {formatCurrency(booking.total_price)}
                              </td>
                              <td className="py-4 px-4">
                                <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${getStatusColor(booking.payment_status)}`}>
                                  {booking.payment_status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
      </div>
    </div>
  );
}