import { motion } from 'framer-motion';
import { Check, X, Clock, AlertCircle } from 'lucide-react';

interface BookingStatusBadgeProps {
  status: 'upcoming' | 'completed' | 'cancelled';
  size?: 'sm' | 'md' | 'lg';
}

export default function BookingStatusBadge({ status, size = 'md' }: BookingStatusBadgeProps) {
  const configs = {
    upcoming: {
      icon: Clock,
      label: 'Upcoming',
      bgColor: 'bg-blue-500/20',
      textColor: 'text-blue-400',
      borderColor: 'border-blue-500/30',
      iconColor: 'text-blue-400',
    },
    completed: {
      icon: Check,
      label: 'Completed',
      bgColor: 'bg-green-500/20',
      textColor: 'text-green-400',
      borderColor: 'border-green-500/30',
      iconColor: 'text-green-400',
    },
    cancelled: {
      icon: X,
      label: 'Cancelled',
      bgColor: 'bg-red-500/20',
      textColor: 'text-red-400',
      borderColor: 'border-red-500/30',
      iconColor: 'text-red-400',
    },
  };

  const config = configs[status];
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  return (
    <motion.span
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`inline-flex items-center gap-1.5 ${sizeClasses[size]} ${config.bgColor} ${config.textColor} ${config.borderColor} border rounded-full font-semibold backdrop-blur-sm`}
    >
      <Icon className={iconSizes[size]} />
      {config.label}
    </motion.span>
  );
}
