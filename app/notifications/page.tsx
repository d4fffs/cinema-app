'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, Bell, Trash2, Check, CheckCheck } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { useNotifications } from '@/lib/hooks/useNotifications';

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'booking_confirmed':
      return '🎟️';
    case 'reminder':
      return '⏰';
    case 'promotion':
      return '🎉';
    case 'wishlist_available':
      return '❤️';
    default:
      return '📬';
  }
};

export default function NotificationsPage() {
  const router = useRouter();
  const { notifications, unreadCount, isLoading, markAsRead, markAllAsRead, deleteNotification } = useNotifications();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleNotificationClick = (notification: any) => {
    markAsRead(notification.id);
    
    // Navigate based on notification type
    if (notification.metadata?.booking_id) {
      router.push('/bookings');
    } else if (notification.metadata?.film_id) {
      router.push(`/film/${notification.metadata.film_id}`);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
        <Navbar />
        <div className="pt-32 pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            {/* Skeleton Header */}
            <div className="mb-8">
              <div className="h-8 w-32 bg-slate-700/50 rounded animate-pulse mb-4"></div>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-slate-700/50 rounded-full animate-pulse"></div>
                  <div>
                    <div className="h-10 w-64 bg-slate-700/50 rounded animate-pulse mb-2"></div>
                    <div className="h-6 w-48 bg-slate-700/50 rounded animate-pulse"></div>
                  </div>
                </div>
                <div className="h-10 w-40 bg-slate-700/50 rounded animate-pulse"></div>
              </div>
            </div>

            {/* Skeleton Notifications */}
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-slate-700/50 rounded-full animate-pulse"></div>
                    <div className="flex-1 space-y-3">
                      <div className="flex justify-between">
                        <div className="h-6 w-3/4 bg-slate-700/50 rounded animate-pulse"></div>
                        <div className="h-6 w-16 bg-slate-700/50 rounded animate-pulse"></div>
                      </div>
                      <div className="h-4 bg-slate-700/50 rounded animate-pulse"></div>
                      <div className="h-4 w-2/3 bg-slate-700/50 rounded animate-pulse"></div>
                      <div className="flex justify-between">
                        <div className="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div>
                        <div className="h-8 w-32 bg-slate-700/50 rounded animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <Navbar />

      <div className="pt-32 pb-16 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 text-slate-400 hover:text-white transition mb-4"
            >
              <ArrowLeft className="w-5 h-5" />
              Back
            </button>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="w-8 h-8 text-blue-400" />
                <div>
                  <h1 className="text-4xl font-bold text-white">Notifications</h1>
                  {unreadCount > 0 && (
                    <p className="text-slate-400 mt-1">
                      {unreadCount} unread {unreadCount === 1 ? 'notification' : 'notifications'}
                    </p>
                  )}
                </div>
              </div>

              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition flex items-center gap-2"
                >
                  <CheckCheck className="w-5 h-5" />
                  Mark All Read
                </button>
              )}
            </div>
          </div>

          {/* Notifications List */}
          {notifications.length === 0 ? (
            <div className="bg-slate-800/40 rounded-2xl p-16 text-center border border-slate-700/50">
              <div className="w-24 h-24 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Bell className="w-12 h-12 text-slate-500" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-2">No notifications</h3>
              <p className="text-slate-400">
                You're all caught up! Check back later for updates.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`bg-slate-800/50 backdrop-blur-md rounded-xl p-6 border transition-all group ${
                    !notification.is_read
                      ? 'border-blue-500/50 bg-blue-600/5'
                      : 'border-slate-700/50 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className="text-4xl flex-shrink-0">
                      {getNotificationIcon(notification.type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <h3 className="text-lg font-bold text-white">
                          {notification.title}
                        </h3>
                        {!notification.is_read && (
                          <span className="px-2 py-1 bg-blue-600/20 text-blue-400 text-xs font-semibold rounded">
                            New
                          </span>
                        )}
                      </div>

                      <p className="text-slate-300 mb-3 leading-relaxed">
                        {notification.message}
                      </p>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-500">
                          {formatDate(notification.created_at)}
                        </span>

                        <div className="flex items-center gap-2">
                          {!notification.is_read && (
                            <button
                              onClick={() => markAsRead(notification.id)}
                              className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg transition flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              Mark as read
                            </button>
                          )}
                          <button
                            onClick={() => deleteNotification(notification.id)}
                            className="p-2 hover:bg-red-600/20 text-red-400 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Action Button */}
                      {(notification.metadata?.booking_id || notification.metadata?.film_id) && (
                        <button
                          onClick={() => handleNotificationClick(notification)}
                          className="mt-3 text-blue-400 hover:text-blue-300 text-sm font-semibold transition"
                        >
                          View Details →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
