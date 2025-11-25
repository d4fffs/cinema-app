import supabase from '@/lib/supabaseClient';

interface CreateNotificationParams {
  userId: string;
  type: 'booking_confirmed' | 'reminder' | 'promotion' | 'wishlist_available';
  title: string;
  message: string;
  metadata?: any;
}

export async function createNotification({
  userId,
  type,
  title,
  message,
  metadata = {}
}: CreateNotificationParams) {
  try {
    const { error } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        type,
        title,
        message,
        metadata
      });

    if (error) throw error;
    console.log('✅ Notification created:', { type, userId });
  } catch (error) {
    console.error('❌ Error creating notification:', error);
  }
}

// Utility functions for specific notification types
export async function sendBookingConfirmationNotification(
  userId: string,
  bookingCode: string,
  filmTitle: string,
  bookingId: string
) {
  await createNotification({
    userId,
    type: 'booking_confirmed',
    title: 'Booking Confirmed! 🎉',
    message: `Your booking for "${filmTitle}" (${bookingCode}) has been confirmed. Show your QR code at the cinema.`,
    metadata: { booking_id: bookingId }
  });
}

export async function sendReminderNotification(
  userId: string,
  filmTitle: string,
  showtime: string,
  bookingId: string
) {
  await createNotification({
    userId,
    type: 'reminder',
    title: 'Showtime Reminder ⏰',
    message: `Don't forget! Your movie "${filmTitle}" starts at ${showtime}. See you at the cinema!`,
    metadata: { booking_id: bookingId }
  });
}

export async function sendPromotionNotification(
  userId: string,
  title: string,
  message: string
) {
  await createNotification({
    userId,
    type: 'promotion',
    title,
    message,
    metadata: {}
  });
}

export async function sendWishlistAvailableNotification(
  userId: string,
  filmTitle: string,
  filmId: string
) {
  await createNotification({
    userId,
    type: 'wishlist_available',
    title: 'Wishlist Movie Available! ❤️',
    message: `"${filmTitle}" from your wishlist is now showing! Book your tickets now.`,
    metadata: { film_id: filmId }
  });
}
