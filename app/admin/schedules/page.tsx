"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Search,
  Calendar,
  Clock,
  MapPin,
  Film,
  Armchair,
  X,
  RefreshCw,
} from "lucide-react";
import supabase from "@/lib/supabaseClient";
import { formatDate } from "@/utils/timeFormatter";
import toast from "react-hot-toast";

interface Schedule {
  id: string;
  film_id: string;
  branch_id: string;
  start_time: string;
  end_time: string;
  studio_number: number;
  seat_type?: string;
  available_seats: number;
  total_seats: number;
  is_active: boolean;
  films: {
    title: string;
    duration?: number;
  };
  branches: {
    name: string;
    location: string;
  };
}

interface GroupedSchedule {
  film_id: string;
  film_title: string;
  film_duration?: number;
  total_schedules: number;
  branches: Set<string>;
  time_slots: Set<string>;
  schedules: Schedule[];
  date_range: {
    start: string;
    end: string;
  };
}

interface Film {
  id: string;
  title: string;
  duration?: number;
  release_date?: string;
  end_date?: string;
}

interface Branch {
  id: string;
  name: string;
  location: string;
  studio_count: number;
}

interface SeatConfig {
  seat_type: string;
  total_seats: number;
}

interface BranchSchedule {
  id: string;
  branch_id: string;
  studio_number: number;
  seat_type: string;
  time_slots: string[];
}

interface BulkFormData {
  film_id: string;
  start_date: string;
  end_date: string;
  branch_schedules: BranchSchedule[];
  is_active: boolean;
}

export default function AdminSchedules() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [groupedSchedules, setGroupedSchedules] = useState<GroupedSchedule[]>([]);
  const [films, setFilms] = useState<Film[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [availableSeatTypes, setAvailableSeatTypes] = useState<SeatConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSeats, setIsLoadingSeats] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<GroupedSchedule | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  
  const [bulkFormData, setBulkFormData] = useState<BulkFormData>({
    film_id: "",
    start_date: "",
    end_date: "",
    branch_schedules: [],
    is_active: true,
  });

  useEffect(() => {
    fetchSchedules();
    fetchFilms();
    fetchBranches();
  }, []);

  useEffect(() => {
    if (schedules.length > 0) {
      groupSchedulesByFilm();
    }
  }, [schedules]);

  const groupSchedulesByFilm = () => {
    const grouped = new Map<string, GroupedSchedule>();

    schedules.forEach((schedule) => {
      const filmId = schedule.film_id;
      
      if (!grouped.has(filmId)) {
        grouped.set(filmId, {
          film_id: filmId,
          film_title: schedule.films.title,
          film_duration: schedule.films.duration,
          total_schedules: 0,
          branches: new Set(),
          time_slots: new Set(),
          schedules: [],
          date_range: {
            start: schedule.start_time,
            end: schedule.start_time,
          },
        });
      }

      const group = grouped.get(filmId)!;
      group.total_schedules++;
      group.branches.add(`${schedule.branches.name} - ${schedule.branches.location}`);
      
      // Extract time only (HH:MM)
      const startTime = new Date(schedule.start_time).toTimeString().slice(0, 5);
      group.time_slots.add(startTime);
      
      group.schedules.push(schedule);

      // Update date range
      if (new Date(schedule.start_time) < new Date(group.date_range.start)) {
        group.date_range.start = schedule.start_time;
      }
      if (new Date(schedule.start_time) > new Date(group.date_range.end)) {
        group.date_range.end = schedule.start_time;
      }
    });

    setGroupedSchedules(Array.from(grouped.values()));
  };

  const fetchSchedules = async (showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const { data, error } = await supabase
        .from("film_schedules")
        .select(
          `
        *,
        films!inner (title, duration),
        branches!inner (name, location)
      `
        )
        .order("start_time", { ascending: false });

      if (error) {
        console.error("Fetch schedules error:", error);
        throw error;
      }
      
      console.log("Fetched schedules:", data);
      setSchedules(data || []);
    } catch (error: any) {
      console.error("Error fetching schedules:", error);
      toast.error(error.message || "Failed to load schedules");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    await fetchSchedules(true);
    toast.success('Schedules refreshed');
  };

  const fetchFilms = async () => {
    try {
      const { data, error } = await supabase
        .from("films")
        .select("id, title, duration, release_date, end_date")
        .order("title");

      if (error) throw error;
      setFilms(data || []);
    } catch (error) {
      console.error("Error fetching films:", error);
    }
  };

  const fetchBranches = async () => {
    try {
      const { data, error } = await supabase
        .from("branches")
        .select("id, name, location, studio_count")
        .order("name");

      if (error) throw error;
      setBranches(data || []);
    } catch (error) {
      console.error("Error fetching branches:", error);
    }
  };

  const fetchAvailableSeatsForBranch = async (branchId: string, studioNumber: number) => {
    try {
      const { data, error } = await supabase
        .from("seats")
        .select("seat_type")
        .eq("branch_id", branchId)
        .eq("studio_number", studioNumber);

      if (error) throw error;

      if (!data || data.length === 0) {
        return [];
      }

      const seatCounts: { [key: string]: number } = {};
      data.forEach((seat: any) => {
        seatCounts[seat.seat_type] = (seatCounts[seat.seat_type] || 0) + 1;
      });

      const seatConfigs: SeatConfig[] = Object.entries(seatCounts).map(
        ([type, count]) => ({
          seat_type: type,
          total_seats: count,
        })
      );

      return seatConfigs;
    } catch (error) {
      console.error("Error fetching available seats:", error);
      return [];
    }
  };

  const calculateEndTime = (startTime: string, durationMinutes: number) => {
    const [hours, minutes] = startTime.split(":").map(Number);
    const startDate = new Date();
    startDate.setHours(hours, minutes, 0, 0);
    
    const endDate = new Date(startDate.getTime() + (durationMinutes + 15) * 60000);
    
    const endHours = endDate.getHours().toString().padStart(2, "0");
    const endMinutes = endDate.getMinutes().toString().padStart(2, "0");
    
    return `${endHours}:${endMinutes}`;
  };

  const generateDateRange = (startDate: string, endDate: string): string[] => {
    const dates: string[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
      dates.push(new Date(date).toISOString().split("T")[0]);
    }
    
    return dates;
  };

  const addBranchSchedule = () => {
    setBulkFormData((prev) => ({
      ...prev,
      branch_schedules: [
        ...prev.branch_schedules,
        {
          id: Math.random().toString(36).substr(2, 9),
          branch_id: "",
          studio_number: 1,
          seat_type: "",
          time_slots: [],
        },
      ],
    }));
  };

  const removeBranchSchedule = (id: string) => {
    setBulkFormData((prev) => ({
      ...prev,
      branch_schedules: prev.branch_schedules.filter((bs) => bs.id !== id),
    }));
  };

  const updateBranchSchedule = (id: string, field: string, value: any) => {
    setBulkFormData((prev) => ({
      ...prev,
      branch_schedules: prev.branch_schedules.map((bs) => {
        if (bs.id === id) {
          // Jika field adalah branch_id, reset studio_number ke 1
          if (field === "branch_id") {
            return { ...bs, [field]: value, studio_number: 1 };
          }
          return { ...bs, [field]: value };
        }
        return bs;
      }),
    }));
  };

  const addTimeSlot = (branchScheduleId: string) => {
    setBulkFormData((prev) => ({
      ...prev,
      branch_schedules: prev.branch_schedules.map((bs) =>
        bs.id === branchScheduleId
          ? { ...bs, time_slots: [...bs.time_slots, "14:00"] }
          : bs
      ),
    }));
  };

  const removeTimeSlot = (branchScheduleId: string, index: number) => {
    setBulkFormData((prev) => ({
      ...prev,
      branch_schedules: prev.branch_schedules.map((bs) =>
        bs.id === branchScheduleId
          ? {
              ...bs,
              time_slots: bs.time_slots.filter((_, i) => i !== index),
            }
          : bs
      ),
    }));
  };

  const updateTimeSlot = (branchScheduleId: string, index: number, time: string) => {
    setBulkFormData((prev) => ({
      ...prev,
      branch_schedules: prev.branch_schedules.map((bs) =>
        bs.id === branchScheduleId
          ? {
              ...bs,
              time_slots: bs.time_slots.map((t, i) => (i === index ? time : t)),
            }
          : bs
      ),
    }));
  };

  // Handler untuk update tanggal otomatis saat film dipilih
  const handleFilmChange = (filmId: string) => {
    const selectedFilm = films.find((f) => f.id === filmId);
    
    if (selectedFilm) {
      const updates: Partial<BulkFormData> = {
        film_id: filmId,
      };

      // Set start_date dari release_date film
      if (selectedFilm.release_date) {
        updates.start_date = selectedFilm.release_date;
      }

      // Set end_date dari end_date film
      if (selectedFilm.end_date) {
        updates.end_date = selectedFilm.end_date;
      }

      setBulkFormData((prev) => ({
        ...prev,
        ...updates,
      }));

      // Tampilkan notifikasi jika tanggal otomatis terisi
      if (selectedFilm.release_date && selectedFilm.end_date) {
        toast.success("Dates automatically set from film schedule");
      } else if (selectedFilm.release_date || selectedFilm.end_date) {
        toast("Date partially set from film schedule");
      }
    }
  };

  // Function untuk mendapatkan available studios berdasarkan branch
  const getAvailableStudios = (branchId: string): number[] => {
    const selectedBranch = branches.find(b => b.id === branchId);
    if (selectedBranch && selectedBranch.studio_count) {
      return Array.from({ length: selectedBranch.studio_count }, (_, i) => i + 1);
    }
    return [];
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!bulkFormData.film_id) {
      toast.error("Please select a film");
      return;
    }

    if (bulkFormData.branch_schedules.length === 0) {
      toast.error("Please add at least one branch schedule");
      return;
    }

    for (const bs of bulkFormData.branch_schedules) {
      if (!bs.branch_id || !bs.seat_type || bs.time_slots.length === 0) {
        toast.error("Please complete all branch schedule fields");
        return;
      }
    }

    try {
      const selectedFilm = films.find((f) => f.id === bulkFormData.film_id);
      if (!selectedFilm?.duration) {
        toast.error("Selected film has no duration set");
        return;
      }

      const dates = generateDateRange(bulkFormData.start_date, bulkFormData.end_date);
      let totalSchedulesCreated = 0;
      const schedulesToInsert: any[] = [];

      for (const date of dates) {
        for (const branchSchedule of bulkFormData.branch_schedules) {
          const seatConfigs = await fetchAvailableSeatsForBranch(
            branchSchedule.branch_id,
            branchSchedule.studio_number
          );

          const seatConfig = seatConfigs.find(
            (s) => s.seat_type === branchSchedule.seat_type
          );

          if (!seatConfig) {
            toast.error(`Seat type ${branchSchedule.seat_type} not found for branch and studio`);
            continue;
          }

          for (const timeSlot of branchSchedule.time_slots) {
            const startDateTime = `${date}T${timeSlot}:00`;
            const endTime = calculateEndTime(timeSlot, selectedFilm.duration);
            const endDateTime = `${date}T${endTime}:00`;

            schedulesToInsert.push({
              film_id: bulkFormData.film_id,
              branch_id: branchSchedule.branch_id,
              studio_number: branchSchedule.studio_number,
              seat_type: branchSchedule.seat_type,
              start_time: startDateTime,
              end_time: endDateTime,
              total_seats: seatConfig.total_seats,
              available_seats: seatConfig.total_seats,
              is_active: bulkFormData.is_active,
            });
            totalSchedulesCreated++;
          }
        }
      }

      if (schedulesToInsert.length > 0) {
        const { data, error } = await supabase
          .from("film_schedules")
          .insert(schedulesToInsert)
          .select();

        if (error) {
          console.error("Supabase error:", error);
          throw new Error(error.message || "Failed to create schedules");
        }

        console.log("Bulk insert successful:", data);
        toast.success(`Successfully created ${totalSchedulesCreated} schedules`);
        setShowModal(false);
        resetBulkForm();
        await fetchSchedules(true);
      }
    } catch (error: any) {
      console.error("Error creating bulk schedules:", error);
      toast.error(error.message || "Failed to create schedules");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this schedule?")) return;

    try {
      const { error } = await supabase
        .from("film_schedules")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast.success("Schedule deleted successfully");
      await fetchSchedules(true);
    } catch (error) {
      console.error("Error deleting schedule:", error);
      toast.error("Failed to delete schedule");
    }
  };

  const handleDeleteAllSchedules = async (filmId: string) => {
    if (!confirm("Are you sure you want to delete ALL schedules for this film?")) return;

    try {
      const { error } = await supabase
        .from("film_schedules")
        .delete()
        .eq("film_id", filmId);

      if (error) throw error;
      toast.success("All schedules deleted successfully");
      await fetchSchedules(true);
      setShowDetailModal(false);
    } catch (error) {
      console.error("Error deleting schedules:", error);
      toast.error("Failed to delete schedules");
    }
  };

  const toggleActive = async (schedule: Schedule) => {
    try {
      const { error } = await supabase
        .from("film_schedules")
        .update({ is_active: !schedule.is_active })
        .eq("id", schedule.id);

      if (error) throw error;
      toast.success(
        `Schedule ${!schedule.is_active ? "activated" : "deactivated"}`
      );
      await fetchSchedules(true);
    } catch (error) {
      console.error("Error toggling schedule:", error);
      toast.error("Failed to update schedule");
    }
  };

  const resetBulkForm = () => {
    setBulkFormData({
      film_id: "",
      start_date: "",
      end_date: "",
      branch_schedules: [],
      is_active: true,
    });
  };

  const filteredSchedules = schedules.filter(
    (schedule) =>
      schedule.films?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.branches?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.seat_type?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredGroupedSchedules = groupedSchedules.filter((group) =>
    group.film_title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getSeatTypeColor = (type: string | undefined | null) => {
    if (!type) return "bg-slate-500/20 text-slate-400";
    
    switch (type.toLowerCase()) {
      case "vip":
        return "bg-yellow-500/20 text-yellow-400";
      case "premium":
        return "bg-purple-500/20 text-purple-400";
      case "regular":
        return "bg-blue-500/20 text-blue-400";
      default:
        return "bg-slate-500/20 text-slate-400";
    }
  };

  const capitalizeFirstLetter = (str: string | undefined | null) => {
    if (!str) return "N/A";
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const selectedFilm = films.find((f) => f.id === bulkFormData.film_id);
  const dateRange = generateDateRange(bulkFormData.start_date, bulkFormData.end_date);
  const totalSchedulesCount = dateRange.length * bulkFormData.branch_schedules.reduce(
    (acc, bs) => acc + bs.time_slots.length,
    0
  );

  return (
    <div className="w-full">
      <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Schedules Configuration
              </h1>
              <p className="text-sm sm:text-base text-slate-400 mt-1">Manage film screening schedules</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                onClick={() => {
                  resetBulkForm();
                  setShowModal(true);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition"
              >
                <Plus className="w-5 h-5" />
                Add Bulk Schedules
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search schedules by film, branch, or seat type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Schedules List */}
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-white">Loading...</div>
            </div>
          ) : filteredGroupedSchedules.length === 0 ? (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-12 text-center border border-slate-700/50">
              <Calendar className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No schedules found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredGroupedSchedules.map((group) => (
                <div
                  key={group.film_id}
                  className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50 hover:border-purple-500/50 transition cursor-pointer"
                  onClick={() => {
                    setSelectedGroup(group);
                    setShowDetailModal(true);
                  }}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-600/20 rounded-lg">
                          <Film className="w-5 h-5 text-purple-400" />
                        </div>
                        <div>
                          <h3 className="text-white font-bold text-lg">
                            {group.film_title}
                          </h3>
                          {group.film_duration && (
                            <p className="text-sm text-slate-400">
                              Duration: {group.film_duration} minutes
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-2 text-slate-300">
                          <Calendar className="w-4 h-4 text-purple-400" />
                          <span>
                            {new Date(group.date_range.start).toLocaleDateString()} - {new Date(group.date_range.end).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-300">
                          <MapPin className="w-4 h-4 text-purple-400" />
                          <span>{group.branches.size} Branch(es)</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-300">
                          <Clock className="w-4 h-4 text-purple-400" />
                          <span>{group.time_slots.size} Time Slot(s)</span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-purple-500/20 text-purple-400">
                          Total: {group.total_schedules} Schedule(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedGroup(group);
                          setShowDetailModal(true);
                        }}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition font-semibold"
                      >
                        View Details
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAllSchedules(group.film_id);
                        }}
                        className="p-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>

      {/* Bulk Creation Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-slate-800 rounded-xl p-6 max-w-5xl w-full my-8 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">
              Create Bulk Schedules
            </h2>

            <div className="space-y-6">
              {/* Film Selection */}
              <div>
                <label className="block text-slate-400 mb-2">Film *</label>
                <select
                  required
                  value={bulkFormData.film_id}
                  onChange={(e) => handleFilmChange(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="">Select film</option>
                  {films.map((film) => (
                    <option key={film.id} value={film.id}>
                      {film.title} {film.duration ? `(${film.duration} min)` : ""}
                      {film.release_date && film.end_date ? ` - ${film.release_date} to ${film.end_date}` : ""}
                    </option>
                  ))}
                </select>
                {selectedFilm?.duration && (
                  <p className="text-xs text-purple-400 mt-1">
                    Duration: {selectedFilm.duration} minutes + 15 min break = {selectedFilm.duration + 15} min total
                  </p>
                )}
                {selectedFilm?.release_date && selectedFilm?.end_date && (
                  <p className="text-xs text-green-400 mt-1">
                    ✓ Dates automatically set from film schedule: {selectedFilm.release_date} to {selectedFilm.end_date}
                  </p>
                )}
              </div>

              {/* Date Range */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-2">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={bulkFormData.start_date}
                    min={new Date().toISOString().split("T")[0]}
                    onChange={(e) =>
                      setBulkFormData({ ...bulkFormData, start_date: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-2">End Date *</label>
                  <input
                    type="date"
                    required
                    value={bulkFormData.end_date}
                    min={bulkFormData.start_date}
                    onChange={(e) =>
                      setBulkFormData({ ...bulkFormData, end_date: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {dateRange.length > 0 && (
                <div className="bg-slate-700/30 rounded-lg p-3">
                  <p className="text-sm text-slate-300">
                    📅 Selected date range: <span className="font-semibold">{dateRange.length} day(s)</span> 
                    {" "}({new Date(bulkFormData.start_date).toLocaleDateString()} - {new Date(bulkFormData.end_date).toLocaleDateString()})
                  </p>
                </div>
              )}

              {/* Branch Schedules */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <label className="block text-slate-400">Branch Schedules *</label>
                  <button
                    type="button"
                    onClick={addBranchSchedule}
                    className="flex items-center gap-2 px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition"
                  >
                    <Plus className="w-4 h-4" />
                    Add Branch
                  </button>
                </div>

                {bulkFormData.branch_schedules.length === 0 ? (
                  <div className="bg-slate-700/30 rounded-lg p-8 text-center">
                    <MapPin className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-slate-400">No branch schedules added yet</p>
                    <p className="text-sm text-slate-500 mt-1">Click "Add Branch" to start</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bulkFormData.branch_schedules.map((branchSchedule, idx) => {
                      const availableStudios = getAvailableStudios(branchSchedule.branch_id);
                      
                      return (
                        <div
                          key={branchSchedule.id}
                          className="bg-slate-700/30 rounded-lg p-4 border border-slate-600"
                        >
                          <div className="flex justify-between items-start mb-4">
                            <h3 className="text-white font-semibold">
                              Branch Schedule #{idx + 1}
                            </h3>
                            <button
                              type="button"
                              onClick={() => removeBranchSchedule(branchSchedule.id)}
                              className="text-red-400 hover:text-red-300 transition"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div>
                              <label className="block text-slate-400 text-sm mb-2">
                                Branch *
                              </label>
                              <select
                                required
                                value={branchSchedule.branch_id}
                                onChange={(e) =>
                                  updateBranchSchedule(
                                    branchSchedule.id,
                                    "branch_id",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
                              >
                                <option value="">Select branch</option>
                                {branches.map((branch) => (
                                  <option key={branch.id} value={branch.id}>
                                    {branch.name} - {branch.location} ({branch.studio_count} studios)
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-slate-400 text-sm mb-2">
                                Studio Number *
                              </label>
                              <select
                                required
                                value={branchSchedule.studio_number}
                                onChange={(e) =>
                                  updateBranchSchedule(
                                    branchSchedule.id,
                                    "studio_number",
                                    Number(e.target.value)
                                  )
                                }
                                disabled={!branchSchedule.branch_id}
                                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {!branchSchedule.branch_id ? (
                                  <option value="">Select branch first</option>
                                ) : availableStudios.length === 0 ? (
                                  <option value="">No studios available</option>
                                ) : (
                                  availableStudios.map((studioNum) => (
                                    <option key={studioNum} value={studioNum}>
                                      Studio {studioNum}
                                    </option>
                                  ))
                                )}
                              </select>
                              {branchSchedule.branch_id && availableStudios.length > 0 && (
                                <p className="text-xs text-purple-400 mt-1">
                                  ✓ {availableStudios.length} studio(s) available
                                </p>
                              )}
                            </div>

                            <div>
                              <label className="block text-slate-400 text-sm mb-2">
                                Seat Type *
                              </label>
                              <select
                                required
                                value={branchSchedule.seat_type}
                                onChange={(e) =>
                                  updateBranchSchedule(
                                    branchSchedule.id,
                                    "seat_type",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
                              >
                                <option value="">Select seat type</option>
                                <option value="regular">Regular</option>
                                <option value="premium">Premium</option>
                                <option value="vip">VIP</option>
                              </select>
                            </div>
                          </div>

                          {/* Time Slots */}
                          <div>
                            <div className="flex justify-between items-center mb-2">
                              <label className="block text-slate-400 text-sm">
                                Time Slots *
                              </label>
                              <button
                                type="button"
                                onClick={() => addTimeSlot(branchSchedule.id)}
                                className="flex items-center gap-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded transition"
                              >
                                <Plus className="w-3 h-3" />
                                Add Time
                              </button>
                            </div>

                            {branchSchedule.time_slots.length === 0 ? (
                              <div className="bg-slate-800/50 rounded p-3 text-center">
                                <Clock className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                                <p className="text-slate-500 text-xs">No time slots added</p>
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                {branchSchedule.time_slots.map((timeSlot, timeIdx) => (
                                  <div
                                    key={timeIdx}
                                    className="flex items-center gap-2 bg-slate-800/50 rounded p-2"
                                  >
                                    <input
                                      type="time"
                                      required
                                      value={timeSlot}
                                      onChange={(e) =>
                                        updateTimeSlot(
                                          branchSchedule.id,
                                          timeIdx,
                                          e.target.value
                                        )
                                      }
                                      className="flex-1 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeTimeSlot(branchSchedule.id, timeIdx)
                                      }
                                      className="text-red-400 hover:text-red-300"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {selectedFilm?.duration && branchSchedule.time_slots.length > 0 && (
                              <p className="text-xs text-purple-400 mt-2">
                                End times will be auto-calculated: +{selectedFilm.duration + 15} minutes
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Summary */}
              {totalSchedulesCount > 0 && (
                <div className="bg-purple-600/20 border border-purple-500/50 rounded-lg p-4">
                  <h3 className="text-purple-400 font-semibold mb-2">📊 Summary</h3>
                  <ul className="text-sm text-slate-300 space-y-1">
                    <li>• Total schedules to create: <span className="font-bold text-white">{totalSchedulesCount}</span></li>
                    <li>• Date range: <span className="font-bold text-white">{dateRange.length} day(s)</span></li>
                    <li>• Branches configured: <span className="font-bold text-white">{bulkFormData.branch_schedules.length}</span></li>
                  </ul>
                </div>
              )}

              {/* Active Status */}
              <div>
                <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bulkFormData.is_active}
                    onChange={(e) =>
                      setBulkFormData({ ...bulkFormData, is_active: e.target.checked })
                    }
                    className="w-4 h-4 text-purple-600 bg-slate-700 border-slate-600 rounded focus:ring-purple-500"
                  />
                  <span>Set all schedules as active</span>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetBulkForm();
                  }}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleBulkSubmit}
                  disabled={
                    !bulkFormData.film_id ||
                    bulkFormData.branch_schedules.length === 0 ||
                    totalSchedulesCount === 0
                  }
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create {totalSchedulesCount} Schedule{totalSchedulesCount !== 1 ? "s" : ""}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedGroup && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-slate-800 rounded-xl p-6 max-w-6xl w-full my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  {selectedGroup.film_title}
                </h2>
                <p className="text-slate-400 mt-1">
                  {selectedGroup.total_schedules} total schedule(s)
                </p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-slate-700/30 rounded-lg p-4">
                <div className="flex items-center gap-2 text-purple-400 mb-2">
                  <MapPin className="w-5 h-5" />
                  <span className="font-semibold">Branches</span>
                </div>
                <p className="text-2xl font-bold text-white">{selectedGroup.branches.size}</p>
                <div className="mt-2 space-y-1">
                  {Array.from(selectedGroup.branches).map((branch, idx) => (
                    <p key={idx} className="text-xs text-slate-400">• {branch}</p>
                  ))}
                </div>
              </div>

              <div className="bg-slate-700/30 rounded-lg p-4">
                <div className="flex items-center gap-2 text-purple-400 mb-2">
                  <Clock className="w-5 h-5" />
                  <span className="font-semibold">Time Slots</span>
                </div>
                <p className="text-2xl font-bold text-white">{selectedGroup.time_slots.size}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {Array.from(selectedGroup.time_slots).sort().map((time, idx) => (
                    <span key={idx} className="text-xs px-2 py-1 bg-purple-600/20 text-purple-400 rounded">
                      {time}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-slate-700/30 rounded-lg p-4">
                <div className="flex items-center gap-2 text-purple-400 mb-2">
                  <Calendar className="w-5 h-5" />
                  <span className="font-semibold">Date Range</span>
                </div>
                <p className="text-sm text-white font-semibold">
                  {new Date(selectedGroup.date_range.start).toLocaleDateString()}
                </p>
                <p className="text-xs text-slate-400">to</p>
                <p className="text-sm text-white font-semibold">
                  {new Date(selectedGroup.date_range.end).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Individual Schedules List */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white mb-3">All Schedules</h3>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {selectedGroup.schedules.map((schedule) => (
                  <div
                    key={schedule.id}
                    className="bg-slate-700/30 rounded-lg p-4 border border-slate-600"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 text-sm text-slate-300 mb-2">
                          <MapPin className="w-4 h-4" />
                          <span className="font-semibold">
                            {schedule.branches.name} - {schedule.branches.location}
                          </span>
                        </div>
                        
                        <div className="flex flex-wrap gap-3 text-sm">
                          <div className="flex items-center gap-2 text-slate-400">
                            <Calendar className="w-3 h-3" />
                            <span>{formatDate(schedule.start_time)}</span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-400">
                            <Clock className="w-3 h-3" />
                            <span>
                              {new Date(schedule.start_time).toTimeString().slice(0, 5)} - {new Date(schedule.end_time).toTimeString().slice(0, 5)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-400">
                            <span>Studio {schedule.studio_number}</span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-400">
                            <Armchair className="w-3 h-3" />
                            <span>
                              {schedule.available_seats}/{schedule.total_seats} seats
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 mt-2">
                          <span
                            className={`px-2 py-1 rounded text-xs font-semibold ${
                              schedule.is_active
                                ? "bg-green-500/20 text-green-400"
                                : "bg-slate-500/20 text-slate-400"
                            }`}
                          >
                            {schedule.is_active ? "Active" : "Inactive"}
                          </span>
                          {schedule.seat_type && (
                            <span
                              className={`px-2 py-1 rounded text-xs font-semibold ${getSeatTypeColor(
                                schedule.seat_type
                              )}`}
                            >
                              {capitalizeFirstLetter(schedule.seat_type)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => toggleActive(schedule)}
                          className={`px-3 py-1 rounded text-sm transition font-semibold ${
                            schedule.is_active
                              ? "bg-slate-600 hover:bg-slate-700 text-white"
                              : "bg-green-600 hover:bg-green-700 text-white"
                          }`}
                        >
                          {schedule.is_active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          onClick={() => handleDelete(schedule.id)}
                          className="p-2 bg-red-600 hover:bg-red-700 text-white rounded transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 mt-6 pt-6 border-t border-slate-700">
              <button
                onClick={() => setShowDetailModal(false)}
                className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
              >
                Close
              </button>
              <button
                onClick={() => handleDeleteAllSchedules(selectedGroup.film_id)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition font-semibold"
              >
                Delete All Schedules
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}