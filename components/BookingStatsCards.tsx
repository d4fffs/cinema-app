'use client';

import { motion } from 'framer-motion';
import { Ticket, Clock, CheckCircle, XCircle, DollarSign } from 'lucide-react';
import { BookingStats } from '@/lib/hooks/useBookings';
import { formatCurrency } from '@/utils/formatCurrency';

interface BookingStatsCardsProps {
  stats: BookingStats;
}

export default function BookingStatsCards({ stats }: BookingStatsCardsProps) {
  const cards = [
    {
      title: 'Total Bookings',
      value: stats.totalBookings,
      icon: Ticket,
      color: 'from-purple-600 to-pink-600',
      bgColor: 'bg-purple-600/20',
      iconColor: 'text-purple-400',
    },
    {
      title: 'Upcoming',
      value: stats.upcomingBookings,
      icon: Clock,
      color: 'from-blue-600 to-cyan-600',
      bgColor: 'bg-blue-600/20',
      iconColor: 'text-blue-400',
    },
    {
      title: 'Completed',
      value: stats.completedBookings,
      icon: CheckCircle,
      color: 'from-green-600 to-emerald-600',
      bgColor: 'bg-green-600/20',
      iconColor: 'text-green-400',
    },
    {
      title: 'Cancelled',
      value: stats.cancelledBookings,
      icon: XCircle,
      color: 'from-red-600 to-rose-600',
      bgColor: 'bg-red-600/20',
      iconColor: 'text-red-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-4 hover:border-purple-500/50 transition-all"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2 rounded-lg ${card.bgColor}`}>
                <Icon className={`w-5 h-5 ${card.iconColor}`} />
              </div>
            </div>
            <p className="text-slate-400 text-sm mb-1">{card.title}</p>
            <p className="text-2xl font-bold text-white">{card.value}</p>
          </motion.div>
        );
      })}

      {/* Total Spent Card - Full Width */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="col-span-2 lg:col-span-4 bg-gradient-to-r from-purple-600/20 to-pink-600/20 backdrop-blur-sm rounded-xl border border-purple-500/30 p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-purple-300 text-sm mb-2 flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Total Spent
            </p>
            <p className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
              {formatCurrency(stats.totalSpent)}
            </p>
            <p className="text-slate-400 text-sm mt-2">
              Across {stats.totalBookings} {stats.totalBookings === 1 ? 'booking' : 'bookings'}
            </p>
          </div>
          <div className="hidden sm:block">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
              <DollarSign className="w-10 h-10 text-white" />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
