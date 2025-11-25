"use client";

import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Search, Film as FilmIcon, Calendar, Clock, Eye, EyeOff, RefreshCw } from "lucide-react";
import supabase from "@/lib/supabaseClient";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDuration } from "@/utils/timeFormatter";
import toast from "react-hot-toast";
import Image from "next/image";

interface Film {
  id: string;
  title: string;
  description: string;
  duration: number;
  price: number;
  image_url: string | null;
  trailer_url: string | null;
  director: string;
  film_cast: string[];
  release_date: string;
  end_date: string | null;
  rating: string;
  status: string;
  is_active: boolean;
  category_ids?: string[];
  category_names?: string[];
}

interface Category {
  id: string;
  name: string;
}

const RATING_OPTIONS = ['SU', 'R13+', 'D17+', 'R21+'];

export default function AdminFilms() {
  const [films, setFilms] = useState<Film[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);
  const [editingFilm, setEditingFilm] = useState<Film | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration: 0,
    price: 0,
    image_url: "",
    trailer_url: "",
    director: "",
    film_cast: "",
    release_date: "",
    end_date: "",
    rating: "",
  });

  useEffect(() => {
    fetchFilms();
    fetchCategories();
  }, []);

  const fetchFilms = async (showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      
      const { data: filmsData, error: filmsError } = await supabase
        .from("films")
        .select("*")
        .order("is_active", { ascending: false })
        .order("status", { ascending: false })
        .order("release_date", { ascending: true });

      if (filmsError) throw filmsError;

      const { data: filmCategoriesData, error: fcError } = await supabase
        .from("film_categories")
        .select(`
          film_id,
          category_id,
          categories (id, name)
        `);

      if (fcError) throw fcError;

      const filmsWithCategories = filmsData?.map(film => {
        const filmCategories = filmCategoriesData?.filter(fc => fc.film_id === film.id) || [];
        return {
          ...film,
          category_ids: filmCategories.map(fc => fc.category_id),
          category_names: filmCategories.map(fc => {
            const cat = fc.categories as any;
            return cat?.name;
          }).filter(Boolean) as string[]
        };
      }) || [];

      setFilms(filmsWithCategories);
    } catch (error) {
      console.error("Error fetching films:", error);
      toast.error("Failed to load films");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    await fetchFilms(true);
    toast.success("Films refreshed");
  };

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name");

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
      toast.error("Failed to load categories");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedCategories.length === 0) {
      toast.error("Please select at least one category");
      return;
    }

    if (formData.end_date && formData.release_date) {
      if (new Date(formData.end_date) < new Date(formData.release_date)) {
        toast.error("End date must be after release date");
        return;
      }
    }

    try {
      const filmData = {
        title: formData.title,
        description: formData.description,
        duration: Number(formData.duration),
        price: Number(formData.price),
        image_url: formData.image_url || null,
        trailer_url: formData.trailer_url || null,
        director: formData.director,
        film_cast: formData.film_cast.split(",").map((cast) => cast.trim()),
        release_date: formData.release_date,
        end_date: formData.end_date || null,
        rating: formData.rating,
      };

      let filmId: string;

      if (editingFilm) {
        const { error } = await supabase
          .from("films")
          .update(filmData)
          .eq("id", editingFilm.id);

        if (error) throw error;
        filmId = editingFilm.id;

        const { error: deleteError } = await supabase
          .from("film_categories")
          .delete()
          .eq("film_id", filmId);

        if (deleteError) throw deleteError;

        toast.success("Film updated successfully");
      } else {
        const { data, error } = await supabase
          .from("films")
          .insert([filmData])
          .select()
          .single();

        if (error) throw error;
        filmId = data.id;
        toast.success("Film created successfully");
      }

      const categoryInserts = selectedCategories.map(categoryId => ({
        film_id: filmId,
        category_id: categoryId
      }));

      const { error: categoryError } = await supabase
        .from("film_categories")
        .insert(categoryInserts);

      if (categoryError) throw categoryError;

      setShowModal(false);
      resetForm();
      // Manual refetch as backup (in case Realtime is not working)
      await fetchFilms();
    } catch (error: any) {
      console.error("Error saving film:", error);
      toast.error(error.message || "Failed to save film");
    }
  };

  const handleEdit = (film: Film) => {
    setEditingFilm(film);
    setFormData({
      title: film.title,
      description: film.description,
      duration: film.duration,
      price: film.price,
      image_url: film.image_url || "",
      trailer_url: film.trailer_url || "",
      director: film.director,
      film_cast: film.film_cast.join(", "),
      release_date: film.release_date,
      end_date: film.end_date || "",
      rating: film.rating,
    });
    
    setSelectedCategories(film.category_ids || []);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this film?")) return;

    try {
      const { error } = await supabase
        .from("films")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast.success("Film deleted successfully");
      // Manual refetch as backup (in case Realtime is not working)
      await fetchFilms();
    } catch (error: any) {
      console.error("Error deleting film:", error);
      toast.error(error.message || "Failed to delete film");
    }
  };

  const toggleActive = async (film: Film) => {
    // Optimistic update: Update UI immediately
    setFilms(prevFilms => 
      prevFilms.map(f => 
        f.id === film.id ? { ...f, is_active: !f.is_active } : f
      )
    );

    try {
      const { error } = await supabase
        .from("films")
        .update({ is_active: !film.is_active })
        .eq("id", film.id);

      if (error) throw error;
      toast.success(`Film ${!film.is_active ? 'activated' : 'deactivated'} successfully`);
      // Refetch to ensure data consistency
      await fetchFilms(true);
    } catch (error: any) {
      console.error("Error toggling film status:", error);
      toast.error(error.message || "Failed to update film status");
      // Revert optimistic update on error
      await fetchFilms(true);
    }
  };

  const resetForm = () => {
    setEditingFilm(null);
    setSelectedCategories([]);
    setFormData({
      title: "",
      description: "",
      duration: 0,
      price: 0,
      image_url: "",
      trailer_url: "",
      director: "",
      film_cast: "",
      release_date: "",
      end_date: "",
      rating: "",
    });
  };

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const filteredFilms = films.filter((film) => {
    const matchesSearch = film.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || film.status === statusFilter;
    const matchesActive = activeFilter === "all" || 
      (activeFilter === "active" && film.is_active) ||
      (activeFilter === "inactive" && !film.is_active);
    return matchesSearch && matchesStatus && matchesActive;
  });

  const activeCount = films.filter(f => f.is_active).length;
  const inactiveCount = films.filter(f => !f.is_active).length;
  const nowShowingCount = films.filter(f => f.status === "now_showing" && f.is_active).length;
  const upcomingCount = films.filter(f => f.status === "upcoming" && f.is_active).length;

  const formatReleaseDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="w-full">
      <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Films Management</h1>
              <p className="text-sm sm:text-base text-slate-400 mt-1">Manage your movie catalog with automatic scheduling</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
              >
                <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button
                onClick={() => {
                  resetForm();
                  setShowModal(true);
                }}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition shadow-lg cursor-pointer w-full sm:w-auto"
              >
                <Plus className="w-5 h-5" />
                <span>Add Film</span>
              </button>
            </div>
          </div>

          <div className="mb-4 flex gap-2 flex-wrap">
            <button
              onClick={() => setActiveFilter("all")}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm sm:text-base font-medium transition cursor-pointer ${
                activeFilter === "all"
                  ? "bg-slate-700 text-white shadow-lg"
                  : "bg-slate-800/50 text-slate-400 hover:bg-slate-700"
              }`}
            >
              All ({films.length})
            </button>
            <button
              onClick={() => setActiveFilter("active")}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm sm:text-base font-medium transition flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
                activeFilter === "active"
                  ? "bg-green-600 text-white shadow-lg"
                  : "bg-slate-800/50 text-slate-400 hover:bg-slate-700"
              }`}
            >
              <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Active</span>
              <span className="sm:hidden">Act.</span> ({activeCount})
            </button>
            <button
              onClick={() => setActiveFilter("inactive")}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm sm:text-base font-medium transition flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
                activeFilter === "inactive"
                  ? "bg-red-600 text-white shadow-lg"
                  : "bg-slate-800/50 text-slate-400 hover:bg-slate-700"
              }`}
            >
              <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Inactive</span>
              <span className="sm:hidden">Inact.</span> ({inactiveCount})
            </button>
          </div>

          <div className="mb-6 flex gap-2 flex-wrap">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm sm:text-base font-medium transition cursor-pointer ${
                statusFilter === "all"
                  ? "bg-purple-600 text-white shadow-lg"
                  : "bg-slate-800/50 text-slate-400 hover:bg-slate-700"
              }`}
            >
              All Status
            </button>
            <button
              onClick={() => setStatusFilter("now_showing")}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm sm:text-base font-medium transition cursor-pointer ${
                statusFilter === "now_showing"
                  ? "bg-green-600 text-white shadow-lg"
                  : "bg-slate-800/50 text-slate-400 hover:bg-slate-700"
              }`}
            >
              <span className="hidden sm:inline">Now Showing</span>
              <span className="sm:hidden">Showing</span> ({nowShowingCount})
            </button>
            <button
              onClick={() => setStatusFilter("upcoming")}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm sm:text-base font-medium transition cursor-pointer ${
                statusFilter === "upcoming"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-slate-800/50 text-slate-400 hover:bg-slate-700"
              }`}
            >
              <span className="hidden sm:inline">Upcoming</span>
              <span className="sm:hidden">Soon</span> ({upcomingCount})
            </button>
          </div>

          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search films by title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-purple-500 transition"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-700 border-t-purple-600"></div>
            </div>
          ) : filteredFilms.length === 0 ? (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-12 text-center border border-slate-700/50">
              <FilmIcon className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">No films found</h3>
              <p className="text-slate-400">
                {searchTerm ? "Try adjusting your search" : "Start by adding your first film"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFilms.map((film) => (
                <div
                  key={film.id}
                  className={`bg-slate-800/50 backdrop-blur-sm rounded-xl overflow-hidden border transition hover:border-purple-500/50 ${
                    film.is_active 
                      ? 'border-slate-700/50' 
                      : 'border-red-900/50 opacity-60'
                  }`}
                >
                  <div className="flex gap-3 sm:gap-4 p-3 sm:p-4">
                    {/* Thumbnail */}
                    <div className="relative w-16 h-24 sm:w-20 sm:h-30 md:w-24 md:h-36 flex-shrink-0 bg-slate-900 rounded-lg overflow-hidden">
                      {film.image_url ? (
                        <Image
                          src={film.image_url}
                          alt={film.title}
                          fill
                          sizes="(max-width: 640px) 64px, (max-width: 768px) 80px, 96px"
                          className={`object-cover ${!film.is_active ? 'grayscale' : ''}`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FilmIcon className="w-10 h-10 text-slate-600" />
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 sm:gap-4 mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-white font-bold text-sm sm:text-base md:text-lg mb-1 truncate" title={film.title}>
                            {film.title}
                          </h3>
                          <div className="flex items-center gap-1 sm:gap-2 mb-2 flex-wrap">
                            <span className="px-1.5 sm:px-2 py-0.5 bg-purple-600 rounded text-[10px] sm:text-xs font-semibold text-white">
                              {film.rating}
                            </span>
                            {film.status === "upcoming" ? (
                              <span className="px-1.5 sm:px-2 py-0.5 bg-blue-600 text-white text-[10px] sm:text-xs font-semibold rounded flex items-center gap-0.5 sm:gap-1">
                                <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                <span className="hidden sm:inline">Upcoming</span>
                                <span className="sm:hidden">Soon</span>
                              </span>
                            ) : (
                              <span className="px-1.5 sm:px-2 py-0.5 bg-green-600 text-white text-[10px] sm:text-xs font-semibold rounded flex items-center gap-0.5 sm:gap-1">
                                <Calendar className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                <span className="hidden sm:inline">Now Showing</span>
                                <span className="sm:hidden">Showing</span>
                              </span>
                            )}
                            {!film.is_active && (
                              <span className="px-1.5 sm:px-2 py-0.5 bg-red-600 text-white text-[10px] sm:text-xs font-semibold rounded flex items-center gap-0.5 sm:gap-1">
                                <EyeOff className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                <span className="hidden sm:inline">Inactive</span>
                                <span className="sm:hidden">Off</span>
                              </span>
                            )}
                            {film.category_names && film.category_names.length > 0 ? (
                              film.category_names.slice(0, 2).map((catName, idx) => (
                                <span key={idx} className="px-1.5 sm:px-2 py-0.5 bg-slate-700 rounded text-[10px] sm:text-xs text-slate-300 hidden sm:inline">
                                  {catName}
                                </span>
                              ))
                            ) : (
                              <span className="px-1.5 sm:px-2 py-0.5 bg-slate-700 rounded text-[10px] sm:text-xs text-slate-500 italic hidden sm:inline">
                                No category
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <p className="text-slate-400 text-xs sm:text-sm mb-2 sm:mb-3 line-clamp-2">
                        {film.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 md:gap-4 text-xs sm:text-sm text-slate-400 mb-2 sm:mb-3">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span>{formatDuration(film.duration)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span className="hidden sm:inline">{formatReleaseDate(film.release_date)}</span>
                          <span className="sm:hidden">{new Date(film.release_date).toLocaleDateString('en', { month: 'short', year: '2-digit' })}</span>
                        </div>
                        {film.end_date && (
                          <div className="flex items-center gap-1 text-amber-400">
                            <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span>End: {formatReleaseDate(film.end_date)}</span>
                          </div>
                        )}
                        <div className="text-purple-400 font-semibold">
                          {formatCurrency(film.price)}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        <button
                          onClick={() => toggleActive(film)}
                          className={`flex items-center justify-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                            film.is_active
                              ? 'bg-amber-600 hover:bg-amber-700 text-white'
                              : 'bg-green-600 hover:bg-green-700 text-white'
                          }`}
                        >
                          {film.is_active ? <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                          <span className="hidden sm:inline">{film.is_active ? 'Deactivate' : 'Activate'}</span>
                        </button>
                        <button
                          onClick={() => handleEdit(film)}
                          className="flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(film.id)}
                          className="flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-700">
            <h2 className="text-2xl font-bold text-white mb-6">
              {editingFilm ? "Edit Film" : "Add New Film"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-slate-300 mb-2 font-medium">
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  placeholder="Enter film title"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-2 font-medium">
                  Categories <span className="text-red-400">*</span>
                </label>
                <div className="bg-slate-700 border border-slate-600 rounded-lg p-4">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {categories.map((cat) => (
                      <label
                        key={cat.id}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition ${
                          selectedCategories.includes(cat.id)
                            ? 'bg-purple-600 text-white shadow-lg'
                            : 'bg-slate-600 text-slate-300 hover:bg-slate-500'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(cat.id)}
                          onChange={() => toggleCategory(cat.id)}
                          className="hidden"
                        />
                        <span className="text-sm font-medium">{cat.name}</span>
                      </label>
                    ))}
                  </div>
                  {selectedCategories.length === 0 && (
                    <p className="text-red-400 text-sm mt-2">
                      ⚠️ Please select at least one category
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-2 font-medium">
                  Description <span className="text-red-400">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  placeholder="Enter film description"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-300 mb-2 font-medium">
                    Duration (min) <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: Number(e.target.value) })}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-2 font-medium">
                    Price <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-2 font-medium">
                    Rating <span className="text-red-400">*</span>
                  </label>
                  <select
                    required
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  >
                    <option value="">Select Rating</option>
                    {RATING_OPTIONS.map((rating) => (
                      <option key={rating} value={rating}>{rating}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-2 font-medium">
                  Director <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.director}
                  onChange={(e) => setFormData({ ...formData, director: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  placeholder="Director name"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 mb-2 font-medium">
                    Release Date <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.release_date}
                    onChange={(e) => setFormData({ ...formData, release_date: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  />
                  <p className="text-xs text-slate-400 mt-1">📅 Tanggal mulai tayang</p>
                </div>

                <div>
                  <label className="block text-slate-300 mb-2 font-medium">End Date</label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    min={formData.release_date}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  />
                  <p className="text-xs text-slate-400 mt-1">🔚 Otomatis nonaktif setelah tanggal ini</p>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-2 font-medium">
                  Cast <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.film_cast}
                  onChange={(e) => setFormData({ ...formData, film_cast: e.target.value })}
                  placeholder="Actor 1, Actor 2, Actor 3"
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                />
                <p className="text-xs text-slate-400 mt-1">Pisahkan dengan koma (,)</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 mb-2 font-medium">Image URL</label>
                  <input
                    type="url"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-2 font-medium">Trailer URL</label>
                  <input
                    type="url"
                    value={formData.trailer_url}
                    onChange={(e) => setFormData({ ...formData, trailer_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 transition"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition shadow-lg cursor-pointer"
                >
                  {editingFilm ? "Update Film" : "Create Film"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}