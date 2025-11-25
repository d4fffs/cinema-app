'use client';

import { useState, useEffect, use, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, Calendar, MapPin, Film, Star, ArrowLeft, ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react';
import Navbar from '@/components/Navbar';
import WishlistButton from '@/components/WishlistButton';
import { FilmDetailSkeleton } from '@/components/SkeletonLoading';
import supabase from '@/lib/supabaseClient';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDuration, formatDate, formatTime } from '@/utils/timeFormatter';
import toast from 'react-hot-toast';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';

interface Schedule {
  id: string;
  start_time: string;
  end_time: string;
  studio_number: number;
  available_seats: number;
  total_seats: number;
  branches: {
    name: string;
    location: string;
  };
}

interface FilmDetail {
  id: string;
  title: string;
  description: string;
  duration: number;
  price: number;
  image_url: string;
  trailer_url: string;
  director: string;
  film_cast: string[];
  release_date: string;
  rating: string;
  average_rating?: number;
  total_reviews?: number;
  categories: {
    name: string;
  };
}

interface GroupedSchedule {
  date: string;
  displayDate: string;
  dayName: string;
  schedules: Schedule[];
}

export default function FilmDetailPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const router = useRouter();
  const unwrappedParams = use(params);
  const [film, setFilm] = useState<FilmDetail | null>(null);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [groupedSchedules, setGroupedSchedules] = useState<GroupedSchedule[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [dateScrollPosition, setDateScrollPosition] = useState(0);
  const lastFetchTime = useRef<number>(0);

  // Fetch film detail dengan cache check
  const fetchFilmDetail = async (forceRefresh = false) => {
    const now = Date.now();
    const CACHE_DURATION = 5 * 60 * 1000; // 5 menit
    
    // Skip fetch jika data masih fresh dan bukan force refresh
    if (!forceRefresh && lastFetchTime.current && (now - lastFetchTime.current) < CACHE_DURATION) {
      console.log('📦 Using cached film detail, skipping fetch');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('films')
        .select(`
          *,
          categories (name)
        `)
        .eq('id', unwrappedParams.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching film:', error);
        throw error;
      }

      if (!data) {
        throw new Error('Film not found');
      }

      setFilm(data);
      lastFetchTime.current = now;
      console.log('✅ Film detail fetched and cached');
    } catch (error) {
      console.error('Film detail error:', error);
      toast.error('Film tidak ditemukan');
      router.push('/');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch schedules dengan cache check
  const fetchSchedules = async (forceRefresh = false) => {
    const now = Date.now();
    const CACHE_DURATION = 5 * 60 * 1000; // 5 menit
    
    // Skip fetch jika data masih fresh dan bukan force refresh
    if (!forceRefresh && lastFetchTime.current && (now - lastFetchTime.current) < CACHE_DURATION) {
      console.log('📦 Using cached schedules, skipping fetch');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('film_schedules')
        .select(`
          *,
          branches!inner (name, location)
        `)
        .eq('film_id', unwrappedParams.id)
        .eq('is_active', true)
        .gte('start_time', new Date().toISOString())
        .order('start_time');

      if (error) {
        console.error('Error fetching schedules:', error);
        throw error;
      }
      
      // Filter schedules with valid branch data
      const validSchedules = (data || []).filter(schedule => schedule.branches);
      setSchedules(validSchedules);
      console.log('✅ Schedules fetched and cached');
    } catch (error) {
      console.error('Error fetching schedules:', error);
      setSchedules([]);
    }
  };

  // Wrap fetch functions in useCallback
  const fetchAllData = useCallback((forceRefresh = false) => {
    fetchFilmDetail(forceRefresh);
    fetchSchedules(forceRefresh);
  }, [unwrappedParams.id]);

  // Auto-refresh when tab becomes visible (dengan cache check)
  useAutoRefresh({
    enabled: true,
    onRefresh: () => fetchAllData(false), // false = gunakan cache jika masih fresh
  });

  useEffect(() => {
    fetchFilmDetail(true); // Initial fetch dengan force refresh
    fetchSchedules(true);
  }, [unwrappedParams.id]);

  useEffect(() => {
    if (schedules.length > 0) {
      groupSchedulesByDate();
    }
  }, [schedules]);

  const groupSchedulesByDate = () => {
    const grouped: { [key: string]: GroupedSchedule } = {};

    schedules.forEach((schedule) => {
      const date = new Date(schedule.start_time);
      const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
      
      if (!grouped[dateKey]) {
        grouped[dateKey] = {
          date: dateKey,
          displayDate: date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
          }),
          dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
          schedules: []
        };
      }
      
      grouped[dateKey].schedules.push(schedule);
    });

    const sortedGroups = Object.values(grouped).sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    setGroupedSchedules(sortedGroups);
    
    // Set first date as selected by default
    if (sortedGroups.length > 0 && !selectedDate) {
      setSelectedDate(sortedGroups[0].date);
    }
  };

  const getVisibleDates = () => {
    const maxVisible = 5;
    const totalDates = groupedSchedules.length;
    
    if (totalDates <= maxVisible) {
      return groupedSchedules;
    }
    
    const startIndex = Math.min(dateScrollPosition, totalDates - maxVisible);
    return groupedSchedules.slice(startIndex, startIndex + maxVisible);
  };

  const canScrollLeft = () => dateScrollPosition > 0;
  const canScrollRight = () => dateScrollPosition < groupedSchedules.length - 5;

  const scrollDates = (direction: 'left' | 'right') => {
    if (direction === 'left' && canScrollLeft()) {
      setDateScrollPosition(prev => prev - 1);
    } else if (direction === 'right' && canScrollRight()) {
      setDateScrollPosition(prev => prev + 1);
    }
  };

  const getSelectedSchedules = () => {
    const group = groupedSchedules.find(g => g.date === selectedDate);
    return group?.schedules || [];
  };

  // Group schedules by branch for selected date
  const getSchedulesByBranch = () => {
    const selectedSchedules = getSelectedSchedules();
    const byBranch: { [key: string]: Schedule[] } = {};

    selectedSchedules.forEach(schedule => {
      // Skip if branch data is missing
      if (!schedule.branches?.name) return;
      
      const branchName = schedule.branches.name;
      if (!byBranch[branchName]) {
        byBranch[branchName] = [];
      }
      byBranch[branchName].push(schedule);
    });

    return byBranch;
  };

  const handleBooking = async (scheduleId: string) => {
    // Validate schedule ID
    if (!scheduleId || scheduleId === 'undefined') {
      toast.error('Invalid schedule selected');
      return;
    }

    // Check if user is logged in
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error || !session) {
      // User not logged in, redirect to login
      toast.error('Please login first before making a booking');
      router.push('/login');
      return;
    }

    // Verify schedule still exists before redirecting
    const { data: scheduleCheck, error: scheduleError } = await supabase
      .from('film_schedules')
      .select('id, is_active')
      .eq('id', scheduleId)
      .maybeSingle();

    if (scheduleError || !scheduleCheck) {
      toast.error('This schedule is no longer available');
      await fetchSchedules(true); // Force refresh schedules
      return;
    }

    if (!scheduleCheck.is_active) {
      toast.error('This schedule is not active');
      await fetchSchedules(true); // Force refresh schedules
      return;
    }

    // User is logged in and schedule is valid, proceed to booking
    router.push(`/booking/${scheduleId}`);
  };

  const formatDateForDisplay = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  if (isLoading) {
    return <FilmDetailSkeleton />;
  }

  if (!film) return null;

  const visibleDates = getVisibleDates();
  const schedulesByBranch = getSchedulesByBranch();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar />

      <div className="pt-20 pb-16">
        {/* Back Button */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Movies</span>
          </button>
        </div>

        {/* Film Header */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mb-8 md:mb-12">
            {/* Poster */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="md:col-span-1"
            >
              <div className="relative aspect-[2/3] max-w-sm mx-auto md:max-w-none rounded-xl overflow-hidden shadow-2xl">
                {film.image_url ? (
                  <Image
                    src={film.image_url}
                    alt={film.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                    priority={true}
                    placeholder="blur"
                    blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA3gAA//9k="
                    quality={85}
                  />
                ) : (
                  <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                    <Film className="w-16 h-16 sm:w-20 sm:h-20 text-slate-600" />
                  </div>
                )}
              </div>
            </motion.div>

            {/* Info */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="md:col-span-1 lg:col-span-2"
            >
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-slate-700/50">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  {film.rating && (
                    <span className="px-3 py-1 bg-purple-600 rounded-lg text-sm font-semibold text-white">
                      {film.rating}
                    </span>
                  )}
                  {film.categories?.name && (
                    <span className="px-3 py-1 bg-slate-700 rounded-lg text-sm text-slate-300">
                      {film.categories.name}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4">{film.title}</h1>

                <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm sm:text-base text-slate-400 mb-6">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>{formatDuration(film.duration)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>{formatDate(film.release_date)}</span>
                  </div>
                  {film.average_rating && film.average_rating > 0 && (
                    <div className="flex items-center gap-2 text-yellow-400">
                      <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                      <span className="font-semibold">{film.average_rating.toFixed(1)}</span>
                      <span className="text-slate-500">({film.total_reviews} reviews)</span>
                    </div>
                  )}
                </div>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">{film.description}</p>

                {film.director && (
                  <div className="mb-4">
                    <h3 className="text-sm font-semibold text-slate-400 mb-2">Director</h3>
                    <p className="text-white">{film.director}</p>
                  </div>
                )}

                {film.film_cast && film.film_cast.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-slate-400 mb-2">Cast</h3>
                    <p className="text-white">{film.film_cast.join(', ')}</p>
                  </div>
                )}

                <div className="pt-6 border-t border-slate-700">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-sm text-slate-400 mb-1">Ticket Price</p>
                      <p className="text-3xl font-bold text-purple-400">
                        {formatCurrency(film.price)}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 mt-4">
                    <WishlistButton filmId={film.id} size="md" showLabel />
                    <Link
                      href={`/film/${film.id}/reviews`}
                      className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition flex items-center justify-center gap-2 font-semibold"
                    >
                      <MessageSquare className="w-5 h-5" />
                      Reviews & Ratings
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Schedules */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h2 className="text-2xl font-bold text-white mb-6">Available Showtimes</h2>

            {groupedSchedules.length === 0 ? (
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-12 text-center border border-slate-700/50">
                <Calendar className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No showtimes available for this movie</p>
              </div>
            ) : (
              <>
                {/* Date Selector */}
                <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-3 sm:p-4 border border-slate-700/50 mb-6">
                  <div className="flex items-center gap-2 sm:gap-3">
                    {/* Scroll Left Button */}
                    {groupedSchedules.length > 5 && (
                      <button
                        onClick={() => scrollDates('left')}
                        disabled={!canScrollLeft()}
                        className="p-1.5 sm:p-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition flex-shrink-0"
                      >
                        <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      </button>
                    )}

                    {/* Date Buttons */}
                    <div className="flex-1 flex gap-2 sm:gap-3 overflow-x-auto scrollbar-hide">
                      {visibleDates.map((group) => (
                        <button
                          key={group.date}
                          onClick={() => setSelectedDate(group.date)}
                          className={`flex-shrink-0 min-w-[80px] sm:min-w-[100px] py-2 sm:py-3 px-3 sm:px-4 rounded-lg transition ${
                            selectedDate === group.date
                              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                          }`}
                        >
                          <div className="text-center">
                            <div className="text-xs sm:text-sm font-semibold">{group.dayName}</div>
                            <div className="text-[10px] sm:text-xs opacity-80">{formatDateForDisplay(group.date)}</div>
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Scroll Right Button */}
                    {groupedSchedules.length > 5 && (
                      <button
                        onClick={() => scrollDates('right')}
                        disabled={!canScrollRight()}
                        className="p-1.5 sm:p-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition flex-shrink-0"
                      >
                        <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Schedules by Branch */}
                <div className="space-y-6">
                  {Object.entries(schedulesByBranch).map(([branchName, branchSchedules]) => (
                    <div key={branchName} className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 overflow-hidden">
                      {/* Branch Header */}
                      <div className="bg-slate-700/50 px-6 py-4 border-b border-slate-700/50">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-5 h-5 text-purple-400" />
                          <h3 className="text-lg font-bold text-white">{branchName}</h3>
                        </div>
                        {branchSchedules[0]?.branches?.location && (
                          <p className="text-sm text-slate-400 mt-1">
                            {branchSchedules[0].branches.location}
                          </p>
                        )}
                      </div>

                      {/* Time Slots */}
                      <div className="p-4 sm:p-6">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
                          {branchSchedules.map((schedule) => (
                            <button
                              key={schedule.id}
                              onClick={() => handleBooking(schedule.id)}
                              disabled={schedule.available_seats === 0}
                              className={`p-3 sm:p-4 rounded-lg border-2 transition ${
                                schedule.available_seats === 0
                                  ? 'border-slate-700 bg-slate-800/50 cursor-not-allowed opacity-50'
                                  : 'border-purple-500/30 bg-slate-700/50 hover:border-purple-500 hover:bg-purple-500/10'
                              }`}
                            >
                              <div className="text-center">
                                <div className="text-base sm:text-lg font-bold text-white mb-1">
                                  {formatTime(schedule.start_time)}
                                </div>
                                <div className="text-[10px] sm:text-xs text-slate-400">
                                  Studio {schedule.studio_number}
                                </div>
                                <div className={`text-[10px] sm:text-xs mt-1 sm:mt-2 ${
                                  schedule.available_seats === 0 
                                    ? 'text-red-400' 
                                    : schedule.available_seats < 10
                                    ? 'text-amber-400'
                                    : 'text-green-400'
                                }`}>
                                  {schedule.available_seats === 0 
                                    ? 'Sold Out' 
                                    : `${schedule.available_seats} seats`
                                  }
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}