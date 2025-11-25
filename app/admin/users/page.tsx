'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Users, Search, Ban, Download, Eye, Ticket } from 'lucide-react';
import Image from 'next/image';
import AdminSidebar from '@/components/AdminSidebar';
import AdminNavbar from '@/components/AdminNavbar';
import supabase from '@/lib/supabaseClient';
import { checkAuthAndRole } from '@/lib/checkAuth';
import toast from 'react-hot-toast';
import Papa from 'papaparse';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  phone: string | null;
  is_banned: boolean;
  created_at: string;
  last_login_at: string | null;
}

interface UserStats {
  total_bookings: number;
  total_spent: number;
  last_booking_date: string | null;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'admin'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'banned'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    checkAuthAndRole();
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchQuery, roleFilter, statusFilter, users]);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to fetch users');
    } finally {
      setIsLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = [...users];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(user =>
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Role filter
    if (roleFilter !== 'all') {
      filtered = filtered.filter(user => user.role === roleFilter);
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(user =>
        statusFilter === 'banned' ? user.is_banned : !user.is_banned
      );
    }

    setFilteredUsers(filtered);
  };

  const fetchUserStats = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('total_price, created_at')
        .eq('user_id', userId)
        .eq('payment_status', 'paid');

      if (error) throw error;

      const stats: UserStats = {
        total_bookings: data?.length || 0,
        total_spent: data?.reduce((sum, b) => sum + b.total_price, 0) || 0,
        last_booking_date: data && data.length > 0 ? data[0].created_at : null
      };

      setUserStats(stats);
    } catch (error) {
      console.error('Error fetching user stats:', error);
    }
  };

  const handleViewDetails = (user: User) => {
    setSelectedUser(user);
    fetchUserStats(user.id);
    setShowDetailsModal(true);
  };

  const handleBanToggle = async (userId: string, currentStatus: boolean) => {
    const action = currentStatus ? 'unban' : 'ban';
    
    if (!confirm(`Are you sure you want to ${action} this user?`)) return;

    try {
      const { error } = await supabase
        .from('users')
        .update({
          is_banned: !currentStatus,
          banned_at: !currentStatus ? new Date().toISOString() : null,
          banned_reason: !currentStatus ? 'Banned by admin' : null
        })
        .eq('id', userId);

      if (error) throw error;

      toast.success(`User ${action}ned successfully`);
      fetchUsers();
    } catch (error) {
      console.error(`Error ${action}ning user:`, error);
      toast.error(`Failed to ${action} user`);
    }
  };

  const exportToCSV = () => {
    const csvData = filteredUsers.map(user => ({
      Name: user.name,
      Email: user.email,
      Role: user.role,
      Phone: user.phone || '-',
      Status: user.is_banned ? 'Banned' : 'Active',
      'Created At': new Date(user.created_at).toLocaleDateString(),
      'Last Login': user.last_login_at ? new Date(user.last_login_at).toLocaleDateString() : 'Never'
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast.success('Users exported to CSV!');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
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
                <Users className="w-8 h-8 text-blue-400" />
                <h1 className="text-4xl font-bold text-white">User Management</h1>
              </div>
              <p className="text-slate-400">Manage all users and their permissions</p>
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
                      placeholder="Search by name or email..."
                      className="w-full pl-10 pr-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Role Filter */}
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as any)}
                  className="px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="all">All Roles</option>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="banned">Banned</option>
                </select>
              </div>

              {/* Export Button */}
              <div className="mt-4 flex justify-between items-center">
                <p className="text-slate-400">
                  Showing {filteredUsers.length} of {users.length} users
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

            {/* Users Table */}
            {isLoading ? (
              <div className="bg-slate-800/50 backdrop-blur-md rounded-xl border border-slate-700/50 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-700/50 border-b border-slate-600">
                        <th className="px-6 py-4 text-left"><div className="h-4 w-24 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-20 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-16 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-20 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-16 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-left"><div className="h-4 w-20 bg-slate-600/50 rounded animate-pulse"></div></th>
                        <th className="px-6 py-4 text-center"><div className="h-4 w-16 bg-slate-600/50 rounded animate-pulse mx-auto"></div></th>
                      </tr>
                    </thead>
                    <tbody>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <tr key={i} className="border-b border-slate-700/50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-slate-700/50 rounded-full animate-pulse"></div>
                              <div className="h-4 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                            </div>
                          </td>
                          <td className="px-6 py-4"><div className="h-4 w-40 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4"><div className="h-6 w-16 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4"><div className="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4"><div className="h-6 w-16 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4"><div className="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div></td>
                          <td className="px-6 py-4">
                            <div className="flex justify-center gap-2">
                              <div className="w-8 h-8 bg-slate-700/50 rounded-lg animate-pulse"></div>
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
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">User</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Email</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Role</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Phone</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Status</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Joined</th>
                        <th className="px-6 py-4 text-center text-sm font-semibold text-slate-300">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((user) => (
                        <tr key={user.id} className="border-b border-slate-700/50 hover:bg-slate-700/30 transition">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="relative w-10 h-10 rounded-full overflow-hidden bg-slate-700">
                                {user.avatar_url ? (
                                  <Image src={user.avatar_url} alt={user.name} fill className="object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-slate-400 font-semibold">
                                    {user.name.charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </div>
                              <span className="text-white font-medium">{user.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-300">{user.email}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded text-xs font-semibold ${
                              user.role === 'admin'
                                ? 'bg-purple-600/20 text-purple-400'
                                : 'bg-blue-600/20 text-blue-400'
                            }`}>
                              {user.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-300">{user.phone || '-'}</td>
                          <td className="px-6 py-4">
                            {user.is_banned ? (
                              <span className="px-2 py-1 bg-red-600/20 text-red-400 rounded text-xs font-semibold">
                                Banned
                              </span>
                            ) : (
                              <span className="px-2 py-1 bg-green-600/20 text-green-400 rounded text-xs font-semibold">
                                Active
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-slate-400 text-sm">
                            {new Date(user.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleViewDetails(user)}
                                className="p-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg transition"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleBanToggle(user.id, user.is_banned)}
                                className={`p-2 rounded-lg transition ${
                                  user.is_banned
                                    ? 'bg-green-600/20 hover:bg-green-600/30 text-green-400'
                                    : 'bg-red-600/20 hover:bg-red-600/30 text-red-400'
                                }`}
                                title={user.is_banned ? 'Unban User' : 'Ban User'}
                              >
                                <Ban className="w-4 h-4" />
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

      {/* User Details Modal */}
      {showDetailsModal && selectedUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 max-w-2xl w-full p-6">
            <h2 className="text-2xl font-bold text-white mb-6">User Details</h2>
            
            <div className="space-y-4">
              <div className="flex items-center gap-4 mb-6">
                <div className="relative w-20 h-20 rounded-full overflow-hidden bg-slate-700">
                  {selectedUser.avatar_url ? (
                    <Image src={selectedUser.avatar_url} alt={selectedUser.name} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-2xl font-semibold">
                      {selectedUser.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedUser.name}</h3>
                  <p className="text-slate-400">{selectedUser.email}</p>
                </div>
              </div>

              {userStats && (
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-slate-700/50 p-4 rounded-lg text-center">
                    <Ticket className="w-6 h-6 text-blue-400 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-white">{userStats.total_bookings}</div>
                    <div className="text-xs text-slate-400">Total Bookings</div>
                  </div>
                  <div className="bg-slate-700/50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-green-400">{formatCurrency(userStats.total_spent)}</div>
                    <div className="text-xs text-slate-400">Total Spent</div>
                  </div>
                  <div className="bg-slate-700/50 p-4 rounded-lg text-center">
                    <div className="text-sm font-bold text-white">
                      {userStats.last_booking_date
                        ? new Date(userStats.last_booking_date).toLocaleDateString()
                        : 'Never'}
                    </div>
                    <div className="text-xs text-slate-400">Last Booking</div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-slate-400">Phone:</span>
                  <p className="text-white font-medium">{selectedUser.phone || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400">Role:</span>
                  <p className="text-white font-medium">{selectedUser.role}</p>
                </div>
                <div>
                  <span className="text-slate-400">Joined:</span>
                  <p className="text-white font-medium">
                    {new Date(selectedUser.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Status:</span>
                  <p className={`font-medium ${selectedUser.is_banned ? 'text-red-400' : 'text-green-400'}`}>
                    {selectedUser.is_banned ? 'Banned' : 'Active'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
              >
                Close
              </button>
              <button
                onClick={() => router.push('/admin/bookings')}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
              >
                View Bookings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
