'use client';

import { motion } from 'framer-motion';
import { Filter } from 'lucide-react';

interface BookingFilterProps {
  activeFilter: 'all' | 'upcoming' | 'completed' | 'cancelled';
  onFilterChange: (filter: 'all' | 'upcoming' | 'completed' | 'cancelled') => void;
  counts: {
    all: number;
    upcoming: number;
    completed: number;
    cancelled: number;
  };
}

export default function BookingFilter({ activeFilter, onFilterChange, counts }: BookingFilterProps) {
  const filters = [
    { value: 'all' as const, label: 'All Bookings', count: counts.all },
    { value: 'upcoming' as const, label: 'Upcoming', count: counts.upcoming },
    { value: 'completed' as const, label: 'Completed', count: counts.completed },
    { value: 'cancelled' as const, label: 'Cancelled', count: counts.cancelled },
  ];

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Filter className="w-5 h-5 text-purple-400" />
        <h3 className="text-lg font-semibold text-white">Filter Bookings</h3>
      </div>

      <div className="flex flex-wrap gap-3">
        {filters.map((filter) => (
          <motion.button
            key={filter.value}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onFilterChange(filter.value)}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              activeFilter === filter.value
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/30'
                : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700/50 border border-slate-700/50'
            }`}
          >
            {filter.label}
            <span
              className={`ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${
                activeFilter === filter.value
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-700 text-slate-400'
              }`}
            >
              {filter.count}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
