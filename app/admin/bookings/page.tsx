'use client';

import { useState, useEffect } from 'react';
import { Ticket, Search, Download, Eye, XCircle, RefreshCw, DollarSign } from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import AdminNavbar from '@/components/AdminNavbar';
import supabase from '@/lib/supabaseClient';
import { checkAuthAndRole } from '@/lib/checkAuth';
import toast from 'react-hot-toast';
import Papa from 'papaparse';

interface Booking {
  id: string;
  booking_code: string;
  seats: string[];
  total_seats: number;
  total_price: number;
  payment_status: string;
  payment_method: string | null;
  booking_date: string;
  created_at: string;
  refund_amount: number | null;
  refund_reason: string | null;
  users: {
    name: string;
    email: string;
  };
  film_schedules: {
    start_time: string;
    films: {
      title: string;
    };
    branches: {
      name: string;
    };
  };
}

type PaymentStatus = 'all' | 'paid' | 'pending' | 'cancelled' | 'refunded';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus>('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundReason, setRefundReason] = useState('');

  useEffect(() => {
    checkAuthAndRole();
    fetchBookings();

    // Setup realtime subscription
    const subscription = supabase
      .channel('admin_bookings_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings'
        },
        () => {
          fetchBookings();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  useEffect(() => {
    filterBookings();
  }, [searchQuery, statusFilter, dateFilter, bookings]);

  const fetchBookings = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          users (name, email),
          film_schedules (
            start_time,
            films (title),
            branches (name)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBookings(data || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to fetch bookings');
    } finally {
      setIsLoading(false);
    }
  };

  const filterBookings = () => {
    let filtered = [...bookings];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(booking =>
        booking.booking_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        booking.users.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        booking.users.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        booking.film_schedules.films.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(booking => booking.payment_status === statusFilter);
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      filtered = filtered.filter(booking => {
        const bookingDate = new Date(booking.created_at);
        const bookingDay = new Date(bookingDate.getFullYear(), bookingDate.getMonth(), bookingDate.getDate());
        
        switch (dateFilter) {
          case 'today':
            return bookingDay.getTime() === today.getTime();
          case 'week':
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            return bookingDay >= weekAgo;
          case 'month':
            const monthAgo = new Date(today);
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            return bookingDay >= monthAgo;
          default:
            return true;
        }
      });
    }

    setFilteredBookings(filtered);
  };

  const handleViewDetails = (booking: Booking) => {
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  const handleChangeStatus = async (bookingId: string, newStatus: string) => {
    if (!confirm(`Are you sure you want to change status to "${newStatus}"?`)) return;

    try {
      const updateData: any = { payment_status: newStatus };
      
      if (newStatus === 'cancelled') {
        updateData.cancelled_at = new Date().toISOString();
        updateData.cancelled_reason = 'Cancelled by admin';
      }

      const { error } = await supabase
        .from('bookings')
        .update(updateData)
        .eq('id', bookingId);

      if (error) throw error;

      toast.success('Booking status updated!');
      fetchBookings();
      setShowDetailsModal(false);
    } catch (error) {
      console.error('Error updating booking:', error);
      toast.error('Failed to update booking');
    }
  };

  const handleRefund = async () => {
    if (!selectedBooking) return;
    if (!refundReason.trim()) {
      toast.error('Please provide a refund reason');
      return;
    }

    try {
      const { error } = await supabase
        .from('bookings')
        .update({
          payment_status: 'refunded',
          refund_amount: selectedBooking.total_price,
          refund_reason: refundReason,
          refunded_at: new Date().toISOString()
        })
        .eq('id', selectedBooking.id);

      if (error) throw error;

      toast.success('Refund processed successfully!');
      setShowRefundModal(false);
      setShowDetailsModal(false);
      setRefundReason('');
      fetchBookings();
    } catch (error) {
      console.error('Error processing refund:', error);
      toast.error('Failed to process refund');
    }
  };

  const exportToCSV = () => {
    const csvData = filteredBookings.map(booking => ({
      'Booking Code': booking.booking_code,
      'Customer': booking.users.name,
      'Email': booking.users.email,
      'Film': booking.film_schedules.films.title,
      'Branch': booking.film_schedules.branches.name,
      'Showtime': new Date(booking.film_schedules.start_time).toLocaleString(),
      'Seats': booking.seats.join(', '),
      'Total Price': booking.total_price,
      'Status': booking.payment_status,
      'Booking Date': new Date(booking.created_at).toLocaleString()
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast.success('Bookings exported to CSV!');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-600/20 text-green-400';
      case 'pending':
        return 'bg-yellow-600/20 text-yellow-400';
      case 'cancelled':
        return 'bg-red-600/20 text-red-400';
      case 'refunded':
        return 'bg-purple-600/20 text-purple-400';
      default:
        return 'bg-slate-600/20 text-slate-400';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <AdminNavbar />
      
      <div className="flex">
        <AdminSidebar />
        
        <main className="flex-1 p-8 ml-64">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-2">
                <Ticket className="w-8 h-8 text-blue-400" />
                <h1 className="text-4xl font-bold text-white">Booking Management</h1>
              </div>
              <p className="text-slate-400">Manage all customer bookings</p>
            </div>

            {/* Filters & Actions */}
            <div className="bg-slate-800/50 backdrop-blur-md rounded-xl p-6 border border-slate-700/50 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Search */}
                <div className="md:col-span-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by code, customer, or film..."
                      className="w-full pl-10 pr-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as PaymentStatus)}
                  className="px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>

                {/* Date Filter */}
                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="all">All Time</option>
                  <option value="today">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                </select>
              </div>

              {/* Export Button */}
              <div className="mt-4 flex justify-between items-center">
                <p className="text-slate-400">
                  Showing {filteredBookings.length} of {bookings.length} bookings
                </p>
                <button
                  onClick={exportToCSV}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Bookings Table */}
            {isLoading ? (
              <div className="bg-slate-800/50 backdrop-blur-md rounded-xl border border-slate-700/50 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-700/50 border-b border-slate-600">
                        <th className="px-6 py-4 text-left"><div className="h-4 w-24 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-24 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-16 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-24 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-16 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-16 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-16 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-center"><div className="h-4 w-16 bg-slate-600/50 rounded animate-pulse mx-auto"></div></th>
                      </tr>
                    </thead>
                    <tbody>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <tr key={i} className="border-b border-slate-700/50">
                          <td className="px-6 py-4"><div className="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4">
                            <div className="space-y-2">
                              <div className="h-4 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                              <div className="h-3 w-40 bg-slate-700/50 rounded animate-pulse"></div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-2">
                              <div className="h-4 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                              <div className="h-3 w-24 bg-slate-700/50 rounded animate-pulse"></div>
                            </div>
                          </td>
                          <td className="px-6 py-4"><div className="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4"><div className="h-4 w-20 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4"><div className="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4"><div className="h-6 w-16 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4">
                            <div className="flex justify-center">
                              <div className="w-8 h-8 bg-slate-700/50 rounded-lg animate-pulse"></div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="bg-slate-800/50 backdrop-blur-md rounded-xl border border-slate-700/50 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-700/50 border-b border-slate-600">
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Booking Code</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Customer</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Film</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Showtime</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Seats</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Total</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Status</th>
                        <th className="px-6 py-4 text-center text-sm font-semibold text-slate-300">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((booking) => (
                        <tr key={booking.id} className="border-b border-slate-700/50 hover:bg-slate-700/30 transition">
                          <td className="px-6 py-4">
                            <span className="text-blue-400 font-mono font-semibold">{booking.booking_code}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div>
                              <div className="text-white font-medium">{booking.users.name}</div>
                              <div className="text-slate-400 text-sm">{booking.users.email}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div>
                              <div className="text-white font-medium">{booking.film_schedules.films.title}</div>
                              <div className="text-slate-400 text-sm">{booking.film_schedules.branches.name}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-300 text-sm">
                            {new Date(booking.film_schedules.start_time).toLocaleString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </td>
                          <td className="px-6 py-4 text-slate-300">{booking.seats.join(', ')}</td>
                          <td className="px-6 py-4 text-white font-semibold">
                            {formatCurrency(booking.total_price)}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(booking.payment_status)}`}>
                              {booking.payment_status}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleViewDetails(booking)}
                                className="p-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg transition"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Booking Details Modal */}
      {showDetailsModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">Booking Details</h2>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-slate-400">Booking Code:</span>
                  <p className="text-white font-mono font-semibold">{selectedBooking.booking_code}</p>
                </div>
                <div>
                  <span className="text-slate-400">Status:</span>
                  <p>
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(selectedBooking.payment_status)}`}>
                      {selectedBooking.payment_status}
                    </span>
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Customer:</span>
                  <p className="text-white font-medium">{selectedBooking.users.name}</p>
                  <p className="text-slate-400 text-xs">{selectedBooking.users.email}</p>
                </div>
                <div>
                  <span className="text-slate-400">Film:</span>
                  <p className="text-white font-medium">{selectedBooking.film_schedules.films.title}</p>
                  <p className="text-slate-400 text-xs">{selectedBooking.film_schedules.branches.name}</p>
                </div>
                <div>
                  <span className="text-slate-400">Showtime:</span>
                  <p className="text-white font-medium">
                    {new Date(selectedBooking.film_schedules.start_time).toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Seats:</span>
                  <p className="text-white font-medium">{selectedBooking.seats.join(', ')}</p>
                </div>
                <div>
                  <span className="text-slate-400">Total Price:</span>
                  <p className="text-white font-bold">{formatCurrency(selectedBooking.total_price)}</p>
                </div>
                <div>
                  <span className="text-slate-400">Payment Method:</span>
                  <p className="text-white font-medium">{selectedBooking.payment_method || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400">Booking Date:</span>
                  <p className="text-white font-medium">
                    {new Date(selectedBooking.created_at).toLocaleString()}
                  </p>
                </div>
                {selectedBooking.refund_amount && (
                  <>
                    <div>
                      <span className="text-slate-400">Refund Amount:</span>
                      <p className="text-white font-bold">{formatCurrency(selectedBooking.refund_amount)}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Refund Reason:</span>
                      <p className="text-white">{selectedBooking.refund_reason}</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
              >
                Close
              </button>
              
              {selectedBooking.payment_status === 'pending' && (
                <button
                  onClick={() => handleChangeStatus(selectedBooking.id, 'paid')}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Confirm Payment
                </button>
              )}
              
              {selectedBooking.payment_status === 'paid' && (
                <>
                  <button
                    onClick={() => setShowRefundModal(true)}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition flex items-center gap-2"
                  >
                    <DollarSign className="w-4 h-4" />
                    Process Refund
                  </button>
                  <button
                    onClick={() => handleChangeStatus(selectedBooking.id, 'cancelled')}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    Cancel Booking
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Refund Modal */}
      {showRefundModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 max-w-lg w-full p-6">
            <h2 className="text-2xl font-bold text-white mb-6">Process Refund</h2>
            
            <div className="mb-6">
              <p className="text-slate-400 mb-2">
                Refund Amount: <span className="text-white font-bold">{formatCurrency(selectedBooking.total_price)}</span>
              </p>
              <p className="text-slate-400 mb-4">
                Booking Code: <span className="text-blue-400 font-mono">{selectedBooking.booking_code}</span>
              </p>
              
              <label className="block text-sm font-semibold text-slate-300 mb-2">
                Refund Reason *
              </label>
              <textarea
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Enter reason for refund..."
                rows={4}
                className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowRefundModal(false);
                  setRefundReason('');
                }}
                className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleRefund}
                disabled={!refundReason.trim()}
                className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white rounded-lg transition"
              >
                Confirm Refund
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
