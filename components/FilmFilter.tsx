'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, SlidersHorizontal, ChevronDown } from 'lucide-react';
import supabase from '@/lib/supabaseClient';

interface Category {
  id: string;
  name: string;
}

interface FilterState {
  categories: string[];
  ratings: string[];
  priceRange: [number, number];
  sortBy: string;
}

interface FilmFilterProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: FilterState) => void;
  currentFilters: FilterState;
}

const RATINGS = [
  { value: 'SU', label: 'All Ages (SU)' },
  { value: 'R13+', label: '13+ (R13+)' },
  { value: 'D17+', label: '17+ (D17+)' },
  { value: 'R21+', label: '21+ (R21+)' },
];

const SORT_OPTIONS = [
  { value: 'title_asc', label: 'Title (A-Z)' },
  { value: 'title_desc', label: 'Title (Z-A)' },
  { value: 'price_asc', label: 'Price (Low to High)' },
  { value: 'price_desc', label: 'Price (High to Low)' },
  { value: 'release_date_desc', label: 'Newest First' },
  { value: 'release_date_asc', label: 'Oldest First' },
];

export default function FilmFilter({ isOpen, onClose, onApplyFilters, currentFilters }: FilmFilterProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState<FilterState>(currentFilters);
  const [priceMin, setPriceMin] = useState(0);
  const [priceMax, setPriceMax] = useState(200000);

  useEffect(() => {
    fetchCategories();
    fetchPriceRange();
  }, []);

  useEffect(() => {
    setFilters(currentFilters);
  }, [currentFilters]);

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name')
      .order('name');

    if (data && !error) {
      setCategories(data);
    }
  };

  const fetchPriceRange = async () => {
    const { data, error } = await supabase
      .from('films')
      .select('price')
      .eq('is_active', true)
      .order('price', { ascending: true });

    if (data && !error && data.length > 0) {
      const prices = data.map(f => f.price);
      setPriceMin(Math.min(...prices));
      setPriceMax(Math.max(...prices));
      
      if (filters.priceRange[0] === 0 && filters.priceRange[1] === 200000) {
        setFilters(prev => ({
          ...prev,
          priceRange: [Math.min(...prices), Math.max(...prices)]
        }));
      }
    }
  };

  const handleCategoryToggle = (categoryId: string) => {
    setFilters(prev => ({
      ...prev,
      categories: prev.categories.includes(categoryId)
        ? prev.categories.filter(c => c !== categoryId)
        : [...prev.categories, categoryId]
    }));
  };

  const handleRatingToggle = (rating: string) => {
    setFilters(prev => ({
      ...prev,
      ratings: prev.ratings.includes(rating)
        ? prev.ratings.filter(r => r !== rating)
        : [...prev.ratings, rating]
    }));
  };

  const handlePriceRangeChange = (index: 0 | 1, value: number) => {
    setFilters(prev => ({
      ...prev,
      priceRange: index === 0 
        ? [value, prev.priceRange[1]]
        : [prev.priceRange[0], value]
    }));
  };

  const handleSortChange = (sortBy: string) => {
    setFilters(prev => ({ ...prev, sortBy }));
  };

  const handleApply = () => {
    onApplyFilters(filters);
    onClose();
  };

  const handleClear = () => {
    const clearedFilters: FilterState = {
      categories: [],
      ratings: [],
      priceRange: [priceMin, priceMax],
      sortBy: ''
    };
    setFilters(clearedFilters);
    onApplyFilters(clearedFilters);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* Filter Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[400px] bg-slate-800 shadow-2xl z-50 overflow-y-auto"
          >
            <div className="p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <SlidersHorizontal className="w-6 h-6 text-blue-400" />
                  <h2 className="text-2xl font-bold text-white">Filters</h2>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-slate-700 rounded-lg transition"
                  aria-label="Close filter"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              {/* Sort By */}
              <div className="mb-8">
                <label className="block text-sm font-semibold text-slate-300 mb-3">
                  Sort By
                </label>
                <select
                  value={filters.sortBy}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="">Default</option>
                  {SORT_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Categories */}
              <div className="mb-8">
                <label className="block text-sm font-semibold text-slate-300 mb-3">
                  Category/Genre
                </label>
                <div className="space-y-2">
                  {categories.map(category => (
                    <label
                      key={category.id}
                      className="flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg cursor-pointer hover:bg-slate-700 transition"
                    >
                      <input
                        type="checkbox"
                        checked={filters.categories.includes(category.id)}
                        onChange={() => handleCategoryToggle(category.id)}
                        className="w-5 h-5 rounded border-slate-500 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-800 cursor-pointer"
                      />
                      <span className="text-white">{category.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Ratings */}
              <div className="mb-8">
                <label className="block text-sm font-semibold text-slate-300 mb-3">
                  Age Rating
                </label>
                <div className="space-y-2">
                  {RATINGS.map(rating => (
                    <label
                      key={rating.value}
                      className="flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg cursor-pointer hover:bg-slate-700 transition"
                    >
                      <input
                        type="checkbox"
                        checked={filters.ratings.includes(rating.value)}
                        onChange={() => handleRatingToggle(rating.value)}
                        className="w-5 h-5 rounded border-slate-500 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-800 cursor-pointer"
                      />
                      <span className="text-white">{rating.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="mb-8">
                <label className="block text-sm font-semibold text-slate-300 mb-3">
                  Price Range
                </label>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <input
                      type="number"
                      value={filters.priceRange[0]}
                      onChange={(e) => handlePriceRangeChange(0, parseInt(e.target.value) || priceMin)}
                      min={priceMin}
                      max={filters.priceRange[1]}
                      className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                      placeholder="Min"
                    />
                    <span className="text-slate-400">-</span>
                    <input
                      type="number"
                      value={filters.priceRange[1]}
                      onChange={(e) => handlePriceRangeChange(1, parseInt(e.target.value) || priceMax)}
                      min={filters.priceRange[0]}
                      max={priceMax}
                      className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                      placeholder="Max"
                    />
                  </div>
                  <div className="flex justify-between text-sm text-slate-400">
                    <span>{formatCurrency(filters.priceRange[0])}</span>
                    <span>{formatCurrency(filters.priceRange[1])}</span>
                  </div>
                  <input
                    type="range"
                    min={priceMin}
                    max={priceMax}
                    value={filters.priceRange[1]}
                    onChange={(e) => handlePriceRangeChange(1, parseInt(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleClear}
                  className="flex-1 px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition"
                >
                  Clear All
                </button>
                <button
                  onClick={handleApply}
                  className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
