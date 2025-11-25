'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, MapPin, Film, RefreshCw } from 'lucide-react';
import supabase from '@/lib/supabaseClient';
import toast from 'react-hot-toast';

interface Branch {
  id: string;
  name: string;
  location: string;
  address: string | null;
  contact: string | null;
  description: string | null;
  studio_count: number;
  is_active: boolean;
  created_at: string;
}

const initialFormData = {
  name: '',
  location: '',
  address: '',
  contact: '',
  description: '',
  studio_count: '' as any,
  is_active: true,
};

export default function AdminBranches() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => {
    fetchBranches();
  }, []);

  const fetchBranches = async (showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }
      setBranches(data || []);
    } catch (error) {
      console.error('Error fetching branches:', error);
      toast.error('Failed to load branches');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    await fetchBranches(true);
    toast.success('Branches refreshed');
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.location) {
      toast.error('Please fill in all required fields');
      return;
    }

    // Validate studio_count
    const studioCount = typeof formData.studio_count === 'string' ? parseInt(formData.studio_count) : formData.studio_count;
    
    if (!studioCount || isNaN(studioCount) || studioCount < 1 || studioCount > 20) {
      toast.error('Studio count must be between 1 and 20');
      return;
    }

    try {
      const dataToSave = {
        name: formData.name,
        location: formData.location,
        address: formData.address || null,
        contact: formData.contact || null,
        description: formData.description || null,
        studio_count: studioCount,
        is_active: formData.is_active,
      };

      if (editingBranch) {
        const { error } = await supabase
          .from('branches')
          .update(dataToSave)
          .eq('id', editingBranch.id);

        if (error) {
          console.error('Update error:', error);
          throw error;
        }
        toast.success('Branch updated successfully');
      } else {
        const { error } = await supabase
          .from('branches')
          .insert([dataToSave]);

        if (error) {
          console.error('Insert error:', error);
          throw error;
        }
        toast.success('Branch created successfully');
      }

      setShowModal(false);
      resetForm();
      await fetchBranches(true);
    } catch (error: any) {
      console.error('Error saving branch:', error);
      toast.error(error.message || 'Failed to save branch');
    }
  };

  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch);
    setFormData({
      name: branch.name,
      location: branch.location,
      address: branch.address || '',
      contact: branch.contact || '',
      description: branch.description || '',
      studio_count: branch.studio_count || 1,
      is_active: branch.is_active,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this branch?')) return;

    try {
      const { error } = await supabase
        .from('branches')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Delete error:', error);
        throw error;
      }
      toast.success('Branch deleted successfully');
      await fetchBranches(true);
    } catch (error: any) {
      console.error('Error deleting branch:', error);
      toast.error(error.message || 'Failed to delete branch');
    }
  };

  const toggleActive = async (branch: Branch) => {
    try {
      const { error } = await supabase
        .from('branches')
        .update({ is_active: !branch.is_active })
        .eq('id', branch.id);

      if (error) throw error;
      toast.success(`Branch ${!branch.is_active ? 'activated' : 'deactivated'}`);
      await fetchBranches(true);
    } catch (error: any) {
      console.error('Error toggling branch:', error);
      toast.error(error.message || 'Failed to update branch');
    }
  };

  const resetForm = () => {
    setEditingBranch(null);
    setFormData(initialFormData);
  };

  const filteredBranches = branches.filter(branch =>
    branch.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    branch.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="w-full">
      <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Branches Management</h1>
              <p className="text-sm sm:text-base text-slate-400 mt-1">Manage cinema locations and branches</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
              >
                <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button
                onClick={() => {
                  resetForm();
                  setShowModal(true);
                }}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition w-full sm:w-auto"
              >
                <Plus className="w-5 h-5" />
                <span>Add Branch</span>
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search branches..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Branches Table */}
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-white">Loading...</div>
            </div>
          ) : (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 overflow-hidden">
              {filteredBranches.length === 0 ? (
                <div className="p-12 text-center">
                  <MapPin className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">No branches found</p>
                </div>
              ) : (
                <div className="overflow-x-auto -mx-4 sm:mx-0">
                  <table className="w-full min-w-[640px]">
                    <thead>
                      <tr className="border-b border-slate-700">
                        <th className="text-left py-4 px-6 text-slate-400 font-semibold">Branch Name</th>
                        <th className="text-left py-4 px-6 text-slate-400 font-semibold">Location</th>
                        <th className="text-left py-4 px-6 text-slate-400 font-semibold">Studios</th>
                        <th className="text-left py-4 px-6 text-slate-400 font-semibold">Contact</th>
                        <th className="text-left py-4 px-6 text-slate-400 font-semibold">Status</th>
                        <th className="text-left py-4 px-6 text-slate-400 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBranches.map((branch) => (
                        <tr key={branch.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-purple-600/20 rounded-lg">
                                <MapPin className="w-5 h-5 text-purple-400" />
                              </div>
                              <div>
                                <span className="text-white font-semibold">{branch.name}</span>
                                {branch.address && (
                                  <p className="text-sm text-slate-400">{branch.address}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-slate-300">{branch.location}</td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-2">
                              <Film className="w-4 h-4 text-purple-400" />
                              <span className="text-white font-semibold">{branch.studio_count || 0}</span>
                              <span className="text-slate-400 text-sm">studio{branch.studio_count !== 1 ? 's' : ''}</span>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-slate-300">{branch.contact || '-'}</td>
                          <td className="py-4 px-6">
                            <span className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                              branch.is_active
                                ? 'bg-green-500/20 text-green-400'
                                : 'bg-red-500/20 text-red-400'
                            }`}>
                              {branch.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex gap-2">
                              <button
                                onClick={() => toggleActive(branch)}
                                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                                  branch.is_active
                                    ? 'bg-slate-600 hover:bg-slate-700'
                                    : 'bg-green-600 hover:bg-green-700'
                                } text-white`}
                              >
                                {branch.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                onClick={() => handleEdit(branch)}
                                className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(branch.id)}
                                className="p-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">
              {editingBranch ? 'Edit Branch' : 'Add New Branch'}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-slate-400 mb-2">Branch Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., Cinema XXI Malang Town Square"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Location/City *</label>
                <input
                  type="text"
                  required
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., Malang, Surabaya"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Number of Studios *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="20"
                  value={formData.studio_count}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Allow empty string or valid numbers
                    if (value === '') {
                      setFormData({ ...formData, studio_count: '' as any });
                    } else {
                      const num = parseInt(value);
                      if (!isNaN(num)) {
                        setFormData({ ...formData, studio_count: num });
                      }
                    }
                  }}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., 5"
                />
                <p className="text-xs text-slate-500 mt-1">
                  How many cinema studios are available at this branch? (1-20)
                </p>
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Full Address</label>
                <textarea
                  rows={3}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., Jl. Veteran No. 2, Malang, East Java"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Contact</label>
                <input
                  type="text"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., +62 341 123456 or email@example.com"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="Optional description"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-purple-600 bg-slate-700 border-slate-600 rounded focus:ring-purple-500"
                  />
                  <span>Active Branch</span>
                </label>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition"
                >
                  {editingBranch ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}