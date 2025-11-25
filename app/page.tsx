'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Film, Search, X, ChevronLeft, ChevronRight, Clock, Calendar, SlidersHorizontal } from 'lucide-react';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import FilmCard from '@/components/FilmCard';
import FilmFilter from '@/components/FilmFilter';
import { HomePageSkeleton } from '@/components/SkeletonLoading';
import supabase from '@/lib/supabaseClient';
import { formatCurrency } from '@/utils/formatCurrency';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { applyFiltersToFilms, getFilterCount } from '@/lib/utils/filmFilters';

interface Film {
  id: string;
  title: string;
  description: string;
  duration: number;
  price: number;
  image_url: string | null;
  rating: string;
  status: string;
  release_date: string;
  end_date: string | null;
  average_rating?: number;
  total_reviews?: number;
  category_id?: string | null;
  categories: {
    name: string;
  };
}

type TabType = 'now-showing' | 'upcoming';

interface FilterState {
  categories: string[];
  ratings: string[];
  priceRange: [number, number];
  sortBy: string;
}

export default function HomePage() {
  const router = useRouter();
  const [films, setFilms] = useState<Film[]>([]);
  const [allFilms, setAllFilms] = useState<Film[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('now-showing');
  const [currentPage, setCurrentPage] = useState(0);
  const [searchResults, setSearchResults] = useState<Film[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    categories: [],
    ratings: [],
    priceRange: [0, 200000],
    sortBy: ''
  });
  const filmsPerPage = 5;
  const searchRef = useRef<HTMLDivElement>(null);
  const lastFetchTime = useRef<number>(0);

  // Fetch films dengan cache check - hanya fetch jika data sudah lama (> 5 menit)
  const fetchFilms = async (forceRefresh = false) => {
    const now = Date.now();
    const CACHE_DURATION = 5 * 60 * 1000; // 5 menit dalam milliseconds
    
    // Jika bukan force refresh dan data masih fresh, skip fetch
    if (!forceRefresh && lastFetchTime.current && (now - lastFetchTime.current) < CACHE_DURATION) {
      console.log('📦 Using cached data, skipping fetch');
      return;
    }

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('films')
        .select(`
          *,
          categories (name)
        `)
        .eq('is_active', true)
        .order('release_date', { ascending: false });

      if (error) throw error;
      setAllFilms(data || []);
      filterFilmsByTab(data || [], activeTab, filters);
      lastFetchTime.current = now; // Update timestamp setelah fetch berhasil
      console.log('✅ Data fetched and cached');
    } catch (error) {
      console.error('Error fetching films:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-refresh when tab becomes visible (tapi dengan cache check)
  useAutoRefresh({
    enabled: true,
    onRefresh: () => fetchFilms(false), // false = gunakan cache jika masih fresh
  });

  useEffect(() => {
    fetchFilms(true); // Initial fetch dengan force refresh

    // Setup Realtime Subscription untuk films table
    const filmsSubscription = supabase
      .channel('public_films_changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events: INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'films'
        },
        (payload) => {
          console.log('Film change detected on homepage:', payload);
          
          // Refresh films data when any change occurs (force refresh untuk realtime updates)
          fetchFilms(true);
        }
      )
      .subscribe();

    // Setup Realtime Subscription untuk film_categories table
    const categoriesSubscription = supabase
      .channel('public_film_categories_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'film_categories'
        },
        (payload) => {
          console.log('Film category change detected on homepage:', payload);
          fetchFilms(true); // Force refresh to get updated categories
        }
      )
      .subscribe();

    // Cleanup subscriptions on unmount
    return () => {
      supabase.removeChannel(filmsSubscription);
      supabase.removeChannel(categoriesSubscription);
    };
  }, []);

  useEffect(() => {
    setCurrentPage(0);
  }, [activeTab]);

  useEffect(() => {
    const delaySearch = setTimeout(() => {
      handleSearch(searchQuery);
    }, 300);

    return () => clearTimeout(delaySearch);
  }, [searchQuery, activeTab]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filterFilmsByTab = (filmsList: Film[], tab: TabType, currentFilters: FilterState) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let filtered = filmsList;

    if (tab === 'now-showing') {
      filtered = filmsList.filter(film => {
        const releaseDate = film.release_date ? new Date(film.release_date) : null;
        const endDate = film.end_date ? new Date(film.end_date) : null;
        
        // Smart logic: Show as "now showing" if:
        // 1. Status is explicitly 'now_showing', OR
        // 2. Release date is today or in the past AND (no end date OR end date is today or future)
        if (releaseDate) {
          // Check if film should be showing based on dates (overrides status)
          const isReleased = releaseDate <= today;
          const isNotEnded = !endDate || endDate >= today;
          
          if (isReleased && isNotEnded) {
            return true; // Show in "Now Showing" regardless of status
          }
        }
        
        // Fallback to status (for films without dates)
        return film.status === 'now_showing';
      });
    } else if (tab === 'upcoming') {
      filtered = filmsList.filter(film => {
        const releaseDate = film.release_date ? new Date(film.release_date) : null;
        
        // Smart logic: Show as "upcoming" if:
        // 1. Release date is in the future (overrides status)
        if (releaseDate && releaseDate > today) {
          return true; // Show in "Upcoming" regardless of status
        }
        
        // Fallback to status (for films without release date)
        return film.status === 'upcoming';
      });
    }

    // Apply additional filters
    filtered = applyFiltersToFilms(filtered, currentFilters);

    setFilms(filtered);
  };

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
    filterFilmsByTab(allFilms, activeTab, newFilters);
    setCurrentPage(0);
  };

  const handleSearch = (query: string) => {
    if (!query.trim()) {
      filterFilmsByTab(allFilms, activeTab, filters);
      setIsSearching(false);
      setShowDropdown(false);
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    setShowDropdown(true);
    
    const filtered = allFilms.filter(film =>
      film.title.toLowerCase().includes(query.toLowerCase()) ||
      (film.description && film.description.toLowerCase().includes(query.toLowerCase()))
    );

    setSearchResults(filtered);

    // Apply to main films display
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let filteredByTab = filtered;

    if (activeTab === 'now-showing') {
      filteredByTab = filtered.filter(film => {
        const releaseDate = film.release_date ? new Date(film.release_date) : null;
        const endDate = film.end_date ? new Date(film.end_date) : null;
        
        return (
          film.status === 'now_showing' ||
          (releaseDate && releaseDate <= today && (!endDate || endDate >= today))
        );
      });
    } else {
      filteredByTab = filtered.filter(film => {
        const releaseDate = film.release_date ? new Date(film.release_date) : null;
        
        return (
          film.status === 'upcoming' ||
          (releaseDate && releaseDate > today)
        );
      });
    }

    // Apply filters to search results
    filteredByTab = applyFiltersToFilms(filteredByTab, filters);

    setFilms(filteredByTab);
  };

  const clearSearch = () => {
    setSearchQuery('');
    filterFilmsByTab(allFilms, activeTab, filters);
    setIsSearching(false);
    setShowDropdown(false);
    setSearchResults([]);
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setSearchQuery('');
    setIsSearching(false);
    setShowDropdown(false);
    setSearchResults([]);
    filterFilmsByTab(allFilms, tab, filters);
  };

  const handleFilmClick = (filmId: string) => {
    setShowDropdown(false);
    setSearchQuery('');
    router.push(`/film/${filmId}`);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Pagination
  const totalPages = Math.ceil(films.length / filmsPerPage);
  const startIndex = currentPage * filmsPerPage;
  const endIndex = startIndex + filmsPerPage;
  const currentFilms = films.slice(startIndex, endIndex);

  const goToNextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <Navbar />

      {/* Hero Section */}
      <div className="relative pt-20 pb-32 overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-20 right-10 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-10 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16 pt-16">
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
              Book Your Movie Tickets
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">
                Anytime, Anywhere
              </span>
            </h1>
            <p className="text-xl text-slate-300 mb-10 max-w-2xl mx-auto leading-relaxed">
              Experience the magic of cinema with the easiest way to book tickets online
            </p>

            {/* Search Bar with Dropdown */}
            <div className="max-w-2xl mx-auto relative" ref={searchRef}>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none z-10">
                  <div className="bg-blue-500/10 p-2 rounded-lg group-focus-within:bg-blue-500/20 transition">
                    <Search className="h-5 w-5 text-blue-400 group-focus-within:text-blue-300" />
                  </div>
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => searchQuery && setShowDropdown(true)}
                  placeholder="Search your favorite movies here"
                  className="w-full pl-[4.5rem] pr-14 py-5 bg-slate-800/50 backdrop-blur-md border border-slate-700/50 rounded-2xl text-white placeholder-slate-400 text-lg focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition shadow-xl"
                />
                {searchQuery && (
                  <button
                    onClick={clearSearch}
                    className="absolute inset-y-0 right-0 pr-5 flex items-center text-slate-400 hover:text-white transition z-10"
                    aria-label="Clear search"
                  >
                    <div className="bg-red-500/10 hover:bg-red-500/20 p-2 rounded-lg transition">
                      <X className="h-5 w-5" />
                    </div>
                  </button>
                )}
              </div>

              {/* Dropdown Search Results */}
              {showDropdown && searchQuery && (
                <div className="absolute w-full mt-2 bg-slate-800/95 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl max-h-[500px] overflow-y-auto z-50">
                  {searchResults.length > 0 ? (
                    <div className="p-3">
                      {searchResults.map((film) => (
                        <button
                          key={film.id}
                          onClick={() => handleFilmClick(film.id)}
                          className="w-full flex items-start gap-4 p-3 hover:bg-slate-700/50 rounded-xl transition-all group"
                        >
                          {/* Film Poster */}
                          <div className="relative w-20 h-28 flex-shrink-0 rounded-lg overflow-hidden bg-slate-900">
                            {film.image_url ? (
                              <Image
                                src={film.image_url}
                                alt={film.title}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Film className="w-8 h-8 text-slate-600" />
                              </div>
                            )}
                            {film.rating && (
                              <div className="absolute top-1 left-1 px-1.5 py-0.5 bg-purple-600 rounded text-xs font-semibold text-white">
                                {film.rating}
                              </div>
                            )}
                          </div>

                          {/* Film Info */}
                          <div className="flex-1 text-left">
                            <h3 className="text-white font-semibold text-base group-hover:text-blue-400 transition line-clamp-1">
                              {film.title}
                            </h3>
                            <p className="text-slate-400 text-sm mt-1 line-clamp-2">
                              {film.description}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                <span>{film.duration} min</span>
                              </div>
                              {film.categories && (
                                <span className="px-2 py-0.5 bg-slate-700/50 rounded">
                                  {film.categories.name}
                                </span>
                              )}
                              {film.status === 'upcoming' ? (
                                <span className="px-2 py-0.5 bg-blue-600/50 rounded flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  Upcoming
                                </span>
                              ) : (
                                <span className="text-green-400 font-semibold">
                                  {formatCurrency(film.price)}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center">
                      <div className="w-16 h-16 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Film className="w-8 h-8 text-slate-500" />
                      </div>
                      <p className="text-slate-400">
                        No movies found for "<span className="text-white font-semibold">{searchQuery}</span>"
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Search Results Info (Below search bar) */}
              {isSearching && !showDropdown && (
                <div className="mt-4 text-center">
                  <p className="text-slate-400">
                    {films.length === 0 ? (
                      <>No movies found for "<span className="text-white font-semibold">{searchQuery}</span>"</>
                    ) : (
                      <>Found <span className="text-blue-400 font-semibold">{films.length}</span> {films.length === 1 ? 'movie' : 'movies'} for "<span className="text-white font-semibold">{searchQuery}</span>"</>
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Tabs Section */}
          <div className="text-center mb-8 sm:mb-10 md:mb-12 px-4">
            <div className="flex items-center justify-center gap-4 mb-6 sm:mb-8">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">Choose Your Movie</h2>
              
              {/* Filter Button */}
              <button
                onClick={() => setIsFilterOpen(true)}
                className="relative p-3 bg-slate-800/50 hover:bg-slate-700/50 rounded-xl transition group"
                aria-label="Open filters"
              >
                <SlidersHorizontal className="w-6 h-6 text-slate-300 group-hover:text-white transition" />
                {getFilterCount(filters) > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {getFilterCount(filters)}
                  </span>
                )}
              </button>
            </div>
            
            <div className="flex justify-center gap-6 sm:gap-8 md:gap-12 mb-6 sm:mb-8">
              <button
                onClick={() => handleTabChange('now-showing')}
                className={`pb-2 sm:pb-3 text-base sm:text-lg md:text-xl font-semibold cursor-pointer transition-all relative ${
                  activeTab === 'now-showing'
                    ? 'text-blue-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Now Showing
                {activeTab === 'now-showing' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 sm:h-1 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full"></div>
                )}
              </button>
              
              <button
                onClick={() => handleTabChange('upcoming')}
                className={`pb-2 sm:pb-3 text-base sm:text-lg md:text-xl font-semibold cursor-pointer transition-all relative ${
                  activeTab === 'upcoming'
                    ? 'text-blue-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Upcoming
                {activeTab === 'upcoming' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 sm:h-1 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full"></div>
                )}
              </button>
            </div>

            {/* Active Filters Display */}
            {getFilterCount(filters) > 0 && (
              <div className="flex flex-wrap justify-center gap-2 mb-4">
                {filters.sortBy && (
                  <span className="px-3 py-1 bg-blue-600/20 text-blue-300 rounded-full text-sm">
                    Sorted
                  </span>
                )}
                {filters.categories.length > 0 && (
                  <span className="px-3 py-1 bg-purple-600/20 text-purple-300 rounded-full text-sm">
                    {filters.categories.length} {filters.categories.length === 1 ? 'Category' : 'Categories'}
                  </span>
                )}
                {filters.ratings.length > 0 && (
                  <span className="px-3 py-1 bg-pink-600/20 text-pink-300 rounded-full text-sm">
                    {filters.ratings.length} {filters.ratings.length === 1 ? 'Rating' : 'Ratings'}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Film Filter Component */}
          <FilmFilter
            isOpen={isFilterOpen}
            onClose={() => setIsFilterOpen(false)}
            onApplyFilters={handleApplyFilters}
            currentFilters={filters}
          />

          {/* Films Display */}
          <div className="relative">
            {isLoading ? (
              <HomePageSkeleton count={
                (() => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  
                  if (activeTab === 'now-showing') {
                    return allFilms.filter(film => {
                      const releaseDate = film.release_date ? new Date(film.release_date) : null;
                      const endDate = film.end_date ? new Date(film.end_date) : null;
                      return (
                        film.status === 'now_showing' ||
                        (releaseDate && releaseDate <= today && (!endDate || endDate >= today))
                      );
                    }).length || 5;
                  } else {
                    return allFilms.filter(film => {
                      const releaseDate = film.release_date ? new Date(film.release_date) : null;
                      return (
                        film.status === 'upcoming' ||
                        (releaseDate && releaseDate > today)
                      );
                    }).length || 5;
                  }
                })()
              } />
            ) : films.length === 0 ? (
              <div className="bg-slate-800/40 backdrop-blur-md rounded-2xl p-16 text-center border border-slate-700/50">
                <div className="w-24 h-24 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Film className="w-12 h-12 text-slate-500" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  {isSearching ? 'No Movies Found' : 'No Movies Available'}
                </h3>
                <p className="text-slate-400 mb-6">
                  {isSearching 
                    ? `Try searching with different keywords` 
                    : activeTab === 'upcoming' 
                      ? 'No upcoming movies at the moment'
                      : 'Check back soon for new releases'
                  }
                </p>
                {isSearching && (
                  <button
                    onClick={clearSearch}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
                  >
                    Clear Search
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Navigation Buttons */}
                {totalPages > 1 && (
                  <>
                    <button
                      onClick={goToPrevPage}
                      disabled={currentPage === 0}
                      className={`absolute left-0 sm:left-2 md:left-0 top-1/2 -translate-y-1/2 -translate-x-2 sm:-translate-x-4 md:-translate-x-6 z-10 w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center shadow-xl transition ${
                        currentPage === 0
                          ? 'bg-slate-800/30 text-slate-600 cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-110'
                      }`}
                      aria-label="Previous"
                    >
                      <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" />
                    </button>

                    <button
                      onClick={goToNextPage}
                      disabled={currentPage >= totalPages - 1}
                      className={`absolute right-0 sm:right-2 md:right-0 top-1/2 -translate-y-1/2 translate-x-2 sm:translate-x-4 md:translate-x-6 z-10 w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center shadow-xl transition ${
                        currentPage >= totalPages - 1
                          ? 'bg-slate-800/30 text-slate-600 cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-110'
                      }`}
                      aria-label="Next"
                    >
                      <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" />
                    </button>
                  </>
                )}

                {/* Films Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-6 px-2 sm:px-4 md:px-8 lg:px-12">
                  {currentFilms.map((film, index) => (
                    <FilmCard key={film.id} film={film} index={index} />
                  ))}
                </div>

                {/* Pagination Dots */}
                {totalPages > 1 && (
                  <div className="flex justify-center gap-1.5 sm:gap-2 mt-6 sm:mt-8 md:mt-10">
                    {Array.from({ length: totalPages }).map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentPage(index)}
                        className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${
                          currentPage === index
                            ? 'bg-blue-500 w-6 sm:w-8'
                            : 'bg-slate-600 hover:bg-slate-500 w-1.5 sm:w-2'
                        }`}
                        aria-label={`Go to page ${index + 1}`}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-black/30 backdrop-blur-sm border-t border-slate-700/50 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-slate-400 text-sm">&copy; 2024 Cinema App. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}