"use client";

import { useState, useEffect, useRef } from "react";
import { Plus, Search, Armchair, ChevronDown, ChevronRight, MapPin, Edit, Trash2, Building2 } from "lucide-react";
import supabase from "@/lib/supabaseClient";
import toast from "react-hot-toast";

interface Seat {
  id: string;
  seat_number: string;
  seat_type: string;
  branch_id: string;
  studio_number: number;
  is_available: boolean;
}

interface StudioGroup {
  studio_number: number;
  total_seats: number;
  available_seats: number;
  regular_seats: number;
  premium_seats: number;
  vip_seats: number;
}

interface BranchGroup {
  branch_id: string;
  branch_name: string;
  branch_location: string;
  total_seats: number;
  available_seats: number;
  studios: StudioGroup[];
}

interface Branch {
  id: string;
  name: string;
  location: string;
  studio_count: number;
}

export default function AdminSeats() {
  const [branchGroups, setBranchGroups] = useState<BranchGroup[]>([]);
  const [expandedBranch, setExpandedBranch] = useState<string | null>(null);
  const [expandedStudio, setExpandedStudio] = useState<string | null>(null);
  const [studioSeats, setStudioSeats] = useState<Seat[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSeats, setIsLoadingSeats] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editingSeat, setEditingSeat] = useState<Seat | null>(null);
  
  // Infinite scroll state
  const [displayedSeats, setDisplayedSeats] = useState<Seat[]>([]);
  const [page, setPage] = useState(1);
  const ITEMS_PER_PAGE = 20;
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Studio dropdown states
  const [availableStudiosForm, setAvailableStudiosForm] = useState<number[]>([]);
  const [availableStudiosBulk, setAvailableStudiosBulk] = useState<number[]>([]);

  const [formData, setFormData] = useState({
    seat_number: "",
    seat_type: "regular",
    branch_id: "",
    studio_number: 1,
    is_available: true,
  });

  const [bulkFormData, setBulkFormData] = useState({
    branch_id: "",
    studio_number: 1,
    rows: "ABCDEFGH",
    seatsPerRow: 10,
    seat_type: "regular",
  });

  useEffect(() => {
    fetchBranchGroups();
    fetchBranches();
  }, []);

  useEffect(() => {
    // Setup infinite scroll observer
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && displayedSeats.length < studioSeats.length) {
          setPage((prev) => prev + 1);
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [displayedSeats.length, studioSeats.length]);

  useEffect(() => {
    // Load more items when page changes
    const startIndex = 0;
    const endIndex = page * ITEMS_PER_PAGE;
    setDisplayedSeats(studioSeats.slice(startIndex, endIndex));
  }, [page, studioSeats]);

  // Update available studios for Single Form
  useEffect(() => {
    if (formData.branch_id) {
      const selectedBranch = branches.find(b => b.id === formData.branch_id);
      if (selectedBranch && selectedBranch.studio_count) {
        const studios = Array.from({ length: selectedBranch.studio_count }, (_, i) => i + 1);
        setAvailableStudiosForm(studios);
        
        if (formData.studio_number > selectedBranch.studio_count) {
          setFormData(prev => ({ ...prev, studio_number: 1 }));
        }
      }
    } else {
      setAvailableStudiosForm([]);
    }
  }, [formData.branch_id, branches]);

  // Update available studios for Bulk Form
  useEffect(() => {
    if (bulkFormData.branch_id) {
      const selectedBranch = branches.find(b => b.id === bulkFormData.branch_id);
      if (selectedBranch && selectedBranch.studio_count) {
        const studios = Array.from({ length: selectedBranch.studio_count }, (_, i) => i + 1);
        setAvailableStudiosBulk(studios);
        
        if (bulkFormData.studio_number > selectedBranch.studio_count) {
          setBulkFormData(prev => ({ ...prev, studio_number: 1 }));
        }
      }
    } else {
      setAvailableStudiosBulk([]);
    }
  }, [bulkFormData.branch_id, branches]);

  const fetchBranchGroups = async () => {
    try {
      setIsLoading(true);

      const { data, error } = await supabase
        .from("seats")
        .select(`
          branch_id,
          studio_number,
          seat_type,
          is_available,
          branches (name, location)
        `);

      if (error) throw error;

      // Group by branch first, then by studio
      const grouped = data.reduce((acc: any, seat: any) => {
        const branchId = seat.branch_id;
        
        if (!acc[branchId]) {
          acc[branchId] = {
            branch_id: branchId,
            branch_name: seat.branches?.name || "Unknown",
            branch_location: seat.branches?.location || "",
            total_seats: 0,
            available_seats: 0,
            studios: {}
          };
        }

        acc[branchId].total_seats++;
        if (seat.is_available) acc[branchId].available_seats++;

        // Group by studio within branch
        const studioNum = seat.studio_number;
        if (!acc[branchId].studios[studioNum]) {
          acc[branchId].studios[studioNum] = {
            studio_number: studioNum,
            total_seats: 0,
            available_seats: 0,
            regular_seats: 0,
            premium_seats: 0,
            vip_seats: 0,
          };
        }

        acc[branchId].studios[studioNum].total_seats++;
        if (seat.is_available) acc[branchId].studios[studioNum].available_seats++;
        if (seat.seat_type === "regular") acc[branchId].studios[studioNum].regular_seats++;
        if (seat.seat_type === "premium") acc[branchId].studios[studioNum].premium_seats++;
        if (seat.seat_type === "vip") acc[branchId].studios[studioNum].vip_seats++;

        return acc;
      }, {});

      // Convert to array and sort
      const branchArray = Object.values(grouped).map((branch: any) => ({
        ...branch,
        studios: Object.values(branch.studios).sort((a: any, b: any) => a.studio_number - b.studio_number)
      })) as BranchGroup[];

      branchArray.sort((a, b) => a.branch_name.localeCompare(b.branch_name));

      setBranchGroups(branchArray);
    } catch (error: any) {
      console.error("Error fetching branch groups:", error);
      toast.error("Gagal memuat data cabang");
    } finally {
      setIsLoading(false);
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
    } catch (error: any) {
      console.error("Error fetching branches:", error);
    }
  };

  const fetchStudioSeats = async (branchId: string, studioNumber: number) => {
    try {
      setIsLoadingSeats(true);
      
      const { data, error } = await supabase
        .from("seats")
        .select("*")
        .eq("branch_id", branchId)
        .eq("studio_number", studioNumber)
        .order("seat_number");

      if (error) throw error;
      
      setStudioSeats(data || []);
      setPage(1);
      setDisplayedSeats(data?.slice(0, ITEMS_PER_PAGE) || []);
    } catch (error: any) {
      console.error("Error fetching seats:", error);
      toast.error("Gagal memuat data kursi");
    } finally {
      setIsLoadingSeats(false);
    }
  };

  const toggleBranch = (branchId: string) => {
    if (expandedBranch === branchId) {
      setExpandedBranch(null);
      setExpandedStudio(null);
      setStudioSeats([]);
      setDisplayedSeats([]);
    } else {
      setExpandedBranch(branchId);
      setExpandedStudio(null);
      setStudioSeats([]);
      setDisplayedSeats([]);
    }
  };

  const toggleStudio = async (branchId: string, studioNumber: number) => {
    const key = `${branchId}-${studioNumber}`;
    
    if (expandedStudio === key) {
      setExpandedStudio(null);
      setStudioSeats([]);
      setDisplayedSeats([]);
    } else {
      setExpandedStudio(key);
      await fetchStudioSeats(branchId, studioNumber);
    }
  };

  const handleSubmit = async (e: React.MouseEvent) => {
    e.preventDefault();

    try {
      if (!/^[A-Z]\d+$/.test(formData.seat_number)) {
        toast.error("Format nomor kursi tidak valid (contoh: A1, B10)");
        return;
      }

      if (editingSeat) {
        const { error } = await supabase
          .from("seats")
          .update(formData)
          .eq("id", editingSeat.id);

        if (error) throw error;
        toast.success("Kursi berhasil diupdate");
      } else {
        const { error } = await supabase.from("seats").insert([formData]);

        if (error) {
          if (error.code === "23505") {
            toast.error("Nomor kursi sudah ada di studio ini");
          } else {
            throw error;
          }
          return;
        }
        toast.success("Kursi berhasil dibuat");
      }

      setShowModal(false);
      resetForm();
      fetchBranchGroups();
      
      if (expandedStudio) {
        const [branchId, studioNumber] = expandedStudio.split("-");
        fetchStudioSeats(branchId, parseInt(studioNumber));
      }
    } catch (error: any) {
      console.error("Error saving seat:", error);
      toast.error(error.message || "Gagal menyimpan kursi");
    }
  };

  const handleBulkCreate = async (e: React.MouseEvent) => {
    e.preventDefault();

    try {
      if (!bulkFormData.branch_id) {
        toast.error("Pilih cabang terlebih dahulu");
        return;
      }

      if (!bulkFormData.rows || bulkFormData.rows.trim() === "") {
        toast.error("Masukkan huruf baris");
        return;
      }

      if (bulkFormData.seatsPerRow < 1) {
        toast.error("Jumlah kursi per baris minimal 1");
        return;
      }

      const rows = bulkFormData.rows.toUpperCase().split("");
      const seatsToCreate = [];

      for (const row of rows) {
        if (!/^[A-Z]$/.test(row)) {
          toast.error(`Baris harus berupa huruf A-Z, ditemukan: ${row}`);
          return;
        }
        
        for (let i = 1; i <= bulkFormData.seatsPerRow; i++) {
          seatsToCreate.push({
            seat_number: `${row}${i}`,
            seat_type: bulkFormData.seat_type,
            branch_id: bulkFormData.branch_id,
            studio_number: bulkFormData.studio_number,
            is_available: true,
          });
        }
      }

      const batchSize = 50;
      let successCount = 0;
      let errorCount = 0;

      for (let i = 0; i < seatsToCreate.length; i += batchSize) {
        const batch = seatsToCreate.slice(i, i + batchSize);
        
        const { data, error } = await supabase
          .from("seats")
          .insert(batch)
          .select();

        if (error) {
          if (error.code === "23505") {
            errorCount += batch.length;
          } else if (error.code === "42501") {
            toast.error("Anda tidak memiliki izin untuk membuat kursi. Silakan login ulang.");
            return;
          } else {
            throw error;
          }
        } else {
          successCount += batch.length;
        }
      }

      if (successCount > 0) {
        toast.success(`Berhasil membuat ${successCount} kursi`);
        setShowBulkModal(false);
        resetBulkForm();
        fetchBranchGroups();
      }

    } catch (error: any) {
      console.error("Error creating bulk seats:", error);
      toast.error(error.message || "Gagal membuat kursi");
    }
  };

  const handleEdit = (seat: Seat) => {
    setEditingSeat(seat);
    setFormData({
      seat_number: seat.seat_number,
      seat_type: seat.seat_type,
      branch_id: seat.branch_id,
      studio_number: seat.studio_number,
      is_available: seat.is_available,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus kursi ini?")) return;

    try {
      const { error } = await supabase.from("seats").delete().eq("id", id);

      if (error) throw error;
      toast.success("Kursi berhasil dihapus");
      
      fetchBranchGroups();
      if (expandedStudio) {
        const [branchId, studioNumber] = expandedStudio.split("-");
        fetchStudioSeats(branchId, parseInt(studioNumber));
      }
    } catch (error: any) {
      console.error("Error deleting seat:", error);
      toast.error("Gagal menghapus kursi");
    }
  };

  const toggleAvailability = async (seat: Seat) => {
    try {
      const { error } = await supabase
        .from("seats")
        .update({ is_available: !seat.is_available })
        .eq("id", seat.id);

      if (error) throw error;
      toast.success(`Kursi ${!seat.is_available ? "diaktifkan" : "dinonaktifkan"}`);
      
      fetchBranchGroups();
      if (expandedStudio) {
        const [branchId, studioNumber] = expandedStudio.split("-");
        fetchStudioSeats(branchId, parseInt(studioNumber));
      }
    } catch (error: any) {
      console.error("Error toggling seat:", error);
      toast.error("Gagal mengubah status kursi");
    }
  };

  const resetForm = () => {
    setEditingSeat(null);
    setFormData({
      seat_number: "",
      seat_type: "regular",
      branch_id: "",
      studio_number: 1,
      is_available: true,
    });
    setAvailableStudiosForm([]);
  };

  const resetBulkForm = () => {
    setBulkFormData({
      branch_id: "",
      studio_number: 1,
      rows: "ABCDEFGH",
      seatsPerRow: 10,
      seat_type: "regular",
    });
    setAvailableStudiosBulk([]);
  };

  const filteredBranches = branchGroups.filter((branch) =>
    branch.branch_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    branch.branch_location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getSeatTypeColor = (type: string) => {
    switch (type) {
      case "vip":
        return "bg-yellow-500/20 text-yellow-400";
      case "premium":
        return "bg-purple-500/20 text-purple-400";
      default:
        return "bg-blue-500/20 text-blue-400";
    }
  };

  return (
    <div className="w-full">
      <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Seat Management</h1>
              <p className="text-sm sm:text-base text-slate-400 mt-1">
                Manage cinema seats for each studio
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  resetBulkForm();
                  setShowBulkModal(true);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold rounded-lg transition"
              >
                <Plus className="w-5 h-5" />
                Bulk Create
              </button>
              <button
                onClick={() => {
                  resetForm();
                  setShowModal(true);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition"
              >
                <Plus className="w-5 h-5" />
                Add Seat
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Cari cabang..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Branch Groups */}
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                <div className="text-white">Memuat...</div>
              </div>
            </div>
          ) : filteredBranches.length === 0 ? (
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-12 text-center border border-slate-700/50">
              <Building2 className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">Tidak ada cabang ditemukan</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBranches.map((branch) => {
                const isBranchExpanded = expandedBranch === branch.branch_id;

                return (
                  <div
                    key={branch.branch_id}
                    className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 overflow-hidden"
                  >
                    {/* Branch Header */}
                    <div
                      onClick={() => toggleBranch(branch.branch_id)}
                      className="p-5 cursor-pointer hover:bg-slate-700/30 transition"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-3 rounded-lg">
                            <Building2 className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                              {isBranchExpanded ? (
                                <ChevronDown className="w-5 h-5" />
                              ) : (
                                <ChevronRight className="w-5 h-5" />
                              )}
                              {branch.branch_name}
                            </h3>
                            <p className="text-sm text-slate-400 mt-1 flex items-center gap-2">
                              <MapPin className="w-4 h-4" />
                              {branch.branch_location}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="text-2xl font-bold text-white">
                              {branch.available_seats}/{branch.total_seats}
                            </div>
                            <div className="text-sm text-slate-400">kursi tersedia</div>
                          </div>
                          <div className="px-4 py-2 bg-purple-500/20 rounded-lg">
                            <div className="text-lg font-bold text-purple-400">
                              {branch.studios.length}
                            </div>
                            <div className="text-xs text-purple-300">Studios</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Studios List */}
                    {isBranchExpanded && (
                      <div className="border-t border-slate-700 bg-slate-900/30">
                        <div className="p-4 space-y-2">
                          {branch.studios.map((studio) => {
                            const studioKey = `${branch.branch_id}-${studio.studio_number}`;
                            const isStudioExpanded = expandedStudio === studioKey;

                            return (
                              <div
                                key={studioKey}
                                className="bg-slate-800/50 rounded-lg border border-slate-700/50 overflow-hidden"
                              >
                                {/* Studio Header */}
                                <div
                                  onClick={() => toggleStudio(branch.branch_id, studio.studio_number)}
                                  className="p-4 cursor-pointer hover:bg-slate-700/30 transition"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      {isStudioExpanded ? (
                                        <ChevronDown className="w-5 h-5 text-purple-400" />
                                      ) : (
                                        <ChevronRight className="w-5 h-5 text-slate-400" />
                                      )}
                                      <div className="bg-purple-600/20 p-2 rounded-lg">
                                        <Armchair className="w-5 h-5 text-purple-400" />
                                      </div>
                                      <div>
                                        <h4 className="text-lg font-bold text-white">
                                          Studio {studio.studio_number}
                                        </h4>
                                        <p className="text-xs text-slate-400">
                                          {studio.available_seats}/{studio.total_seats} kursi tersedia
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex gap-2">
                                      {studio.regular_seats > 0 && (
                                        <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs font-semibold">
                                          R: {studio.regular_seats}
                                        </span>
                                      )}
                                      {studio.premium_seats > 0 && (
                                        <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs font-semibold">
                                          P: {studio.premium_seats}
                                        </span>
                                      )}
                                      {studio.vip_seats > 0 && (
                                        <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded text-xs font-semibold">
                                          V: {studio.vip_seats}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Seats Grid with Infinite Scroll */}
                                {isStudioExpanded && (
                                  <div className="border-t border-slate-700/50 bg-slate-900/50">
                                    {isLoadingSeats ? (
                                      <div className="p-8 text-center">
                                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-700 border-t-purple-600"></div>
                                        <p className="text-slate-400 mt-2">Memuat kursi...</p>
                                      </div>
                                    ) : (
                                      <div className="p-4">
                                        <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-8 gap-2 max-h-[400px] overflow-y-auto">
                                          {displayedSeats.map((seat) => (
                                            <div
                                              key={seat.id}
                                              className={`p-3 rounded-lg border-2 transition group hover:scale-105 ${
                                                seat.is_available
                                                  ? "bg-slate-700/50 border-slate-600 hover:border-purple-500"
                                                  : "bg-red-900/20 border-red-800/50"
                                              }`}
                                            >
                                              <div className="flex flex-col items-center gap-1">
                                                <Armchair
                                                  className={`w-5 h-5 ${
                                                    seat.is_available ? "text-purple-400" : "text-red-400"
                                                  }`}
                                                />
                                                <span className="text-white font-bold text-sm">
                                                  {seat.seat_number}
                                                </span>
                                                <span
                                                  className={`px-1.5 py-0.5 rounded text-xs font-semibold ${getSeatTypeColor(
                                                    seat.seat_type
                                                  )}`}
                                                >
                                                  {seat.seat_type[0].toUpperCase()}
                                                </span>
                                              </div>

                                              <div className="flex gap-1 mt-2 opacity-0 group-hover:opacity-100 transition">
                                                <button
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleAvailability(seat);
                                                  }}
                                                  className={`flex-1 px-1 py-1 rounded text-xs font-semibold ${
                                                    seat.is_available
                                                      ? "bg-red-600 hover:bg-red-700"
                                                      : "bg-green-600 hover:bg-green-700"
                                                  } text-white`}
                                                  title={seat.is_available ? "Deactivate" : "Activate"}
                                                >
                                                  {seat.is_available ? "Off" : "On"}
                                                </button>
                                                <button
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleEdit(seat);
                                                  }}
                                                  className="p-1 bg-blue-600 hover:bg-blue-700 text-white rounded"
                                                  title="Edit"
                                                >
                                                  <Edit className="w-3 h-3" />
                                                </button>
                                                <button
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDelete(seat.id);
                                                  }}
                                                  className="p-1 bg-red-600 hover:bg-red-700 text-white rounded"
                                                  title="Hapus"
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                        
                                        {/* Infinite Scroll Trigger */}
                                        {displayedSeats.length < studioSeats.length && (
                                          <div ref={loadMoreRef} className="text-center py-4">
                                            <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-slate-700 border-t-purple-600"></div>
                                          </div>
                                        )}

                                        {displayedSeats.length >= studioSeats.length && studioSeats.length > ITEMS_PER_PAGE && (
                                          <div className="text-center text-slate-500 text-sm mt-4">
                                            Semua kursi telah dimuat ({studioSeats.length} kursi)
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
      </div>

      {/* Single Seat Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">
              {editingSeat ? "Edit Seat" : "Add New Seat"}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-slate-400 mb-2">Seat Number *</label>
                <input
                  type="text"
                  required
                  value={formData.seat_number}
                  onChange={(e) =>
                    setFormData({ ...formData, seat_number: e.target.value.toUpperCase() })
                  }
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="contoh: A1, B5, C10"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Seat Type *</label>
                <select
                  required
                  value={formData.seat_type}
                  onChange={(e) => setFormData({ ...formData, seat_type: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="regular">Regular</option>
                  <option value="premium">Premium</option>
                  <option value="vip">VIP</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Cabang *</label>
                <select
                  required
                  value={formData.branch_id}
                  onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="">Pilih cabang</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} - {branch.location}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Studio Number *</label>
                <select
                  required
                  value={formData.studio_number}
                  onChange={(e) =>
                    setFormData({ ...formData, studio_number: Number(e.target.value) })
                  }
                  disabled={!formData.branch_id}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {!formData.branch_id ? (
                    <option value="">Pilih cabang terlebih dahulu</option>
                  ) : availableStudiosForm.length === 0 ? (
                    <option value="">Tidak ada studio tersedia</option>
                  ) : (
                    availableStudiosForm.map((studioNum) => (
                      <option key={studioNum} value={studioNum}>
                        Studio {studioNum}
                      </option>
                    ))
                  )}
                </select>
                {formData.branch_id && availableStudiosForm.length > 0 && (
                  <p className="text-xs text-purple-400 mt-1">
                    ✓ {availableStudiosForm.length} studios available
                  </p>
                )}
              </div>

              <div>
                <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_available}
                    onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                    className="w-4 h-4 text-purple-600 bg-slate-700 border-slate-600 rounded"
                  />
                  <span>Active Seat</span>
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
                  onClick={handleSubmit}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition"
                >
                  {editingSeat ? "Update" : "Buat"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Create Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">Buat Kursi Massal</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-slate-400 mb-2">Cabang *</label>
                <select
                  required
                  value={bulkFormData.branch_id}
                  onChange={(e) =>
                    setBulkFormData({ ...bulkFormData, branch_id: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="">Pilih cabang</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} - {branch.location}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Studio Number *</label>
                <select
                  required
                  value={bulkFormData.studio_number}
                  onChange={(e) =>
                    setBulkFormData({ ...bulkFormData, studio_number: Number(e.target.value) })
                  }
                  disabled={!bulkFormData.branch_id}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {!bulkFormData.branch_id ? (
                    <option value="">Pilih cabang terlebih dahulu</option>
                  ) : availableStudiosBulk.length === 0 ? (
                    <option value="">Tidak ada studio tersedia</option>
                  ) : (
                    availableStudiosBulk.map((studioNum) => (
                      <option key={studioNum} value={studioNum}>
                        Studio {studioNum}
                      </option>
                    ))
                  )}
                </select>
                {bulkFormData.branch_id && availableStudiosBulk.length > 0 && (
                  <p className="text-xs text-purple-400 mt-1">
                    ✓ {availableStudiosBulk.length} studios available
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Baris *</label>
                <input
                  type="text"
                  required
                  value={bulkFormData.rows}
                  onChange={(e) =>
                    setBulkFormData({ ...bulkFormData, rows: e.target.value.toUpperCase() })
                  }
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  placeholder="contoh: ABCDEFGH"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Masukkan huruf baris (contoh: ABCD untuk baris A, B, C, D)
                </p>
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Kursi Per Baris *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={bulkFormData.seatsPerRow}
                  onChange={(e) =>
                    setBulkFormData({ ...bulkFormData, seatsPerRow: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Seat Type *</label>
                <select
                  required
                  value={bulkFormData.seat_type}
                  onChange={(e) => setBulkFormData({ ...bulkFormData, seat_type: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="regular">Regular</option>
                  <option value="premium">Premium</option>
                  <option value="vip">VIP</option>
                </select>
              </div>

              <div className="bg-slate-700/50 p-4 rounded-lg">
                <p className="text-sm text-slate-300">
                  Akan membuat{" "}
                  <span className="font-bold text-purple-400">
                    {bulkFormData.rows.length * bulkFormData.seatsPerRow}
                  </span>{" "}
                  kursi
                </p>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowBulkModal(false);
                    resetBulkForm();
                  }}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkCreate}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold rounded-lg transition"
                >
                  Buat Kursi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}