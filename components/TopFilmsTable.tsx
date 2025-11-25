'use client';

import { useEffect, useState } from 'react';
import { Film, TrendingUp, Ticket } from 'lucide-react';
import supabase from '@/lib/supabaseClient';
import { formatCurrency } from '@/utils/formatCurrency';
import Image from 'next/image';

interface TopFilm {
  film_id: string;
  film_title: string;
  image_url: string | null;
  total_bookings: number;
  total_revenue: number;
  total_seats_sold: number;
}

export default function TopFilmsTable() {
  const [topFilms, setTopFilms] = useState<TopFilm[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchTopFilms();
  }, []);

  const fetchTopFilms = async () => {
    try {
      setIsLoading(true);

      // Get all confirmed bookings with film schedules
      const { data: bookingsData, error: bookingsError } = await supabase
        .from('bookings')
        .select(`
          total_price,
          seat_numbers,
          payment_status,
          film_schedules!inner (
            film_id,
            films!inner (
              id,
              title,
              image_url
            )
          )
        `)
        .eq('payment_status', 'confirmed');

      console.log('🎬 Top films bookings fetched:', bookingsData?.length || 0);

      if (bookingsError) throw bookingsError;

      // Aggregate by film
      const filmMap = new Map<string, TopFilm>();

      bookingsData?.forEach((booking: any) => {
        const filmSchedule = booking.film_schedules;
        if (!filmSchedule || !filmSchedule.films) return;

        const film = filmSchedule.films;
        const filmId = film.id;

        if (!filmMap.has(filmId)) {
          filmMap.set(filmId, {
            film_id: filmId,
            film_title: film.title,
            image_url: film.image_url,
            total_bookings: 0,
            total_revenue: 0,
            total_seats_sold: 0
          });
        }

        const current = filmMap.get(filmId)!;
        current.total_bookings++;
        current.total_revenue += booking.total_price;
        current.total_seats_sold += booking.seat_numbers?.length || 0;
      });

      // Convert to array and sort by revenue
      const result = Array.from(filmMap.values())
        .sort((a, b) => b.total_revenue - a.total_revenue)
        .slice(0, 10); // Top 10

      setTopFilms(result);
    } catch (error: any) {
      console.error('Error fetching top films:', error?.message || error);
      // Set empty array on error to prevent UI break
      setTopFilms([]);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-slate-700 border-t-purple-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-white mb-1">Top Performing Films</h3>
          <p className="text-sm text-slate-400">Based on revenue and bookings</p>
        </div>
        <div className="p-2 bg-purple-600/20 rounded-lg">
          <TrendingUp className="w-5 h-5 text-purple-400" />
        </div>
      </div>

      {topFilms.length === 0 ? (
        <div className="text-center py-12">
          <Film className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">No film data available</p>
        </div>
      ) : (
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="text-left py-3 px-2 text-slate-400 font-semibold text-sm">Rank</th>
                <th className="text-left py-3 px-2 text-slate-400 font-semibold text-sm">Film</th>
                <th className="text-right py-3 px-2 text-slate-400 font-semibold text-sm">Revenue</th>
                <th className="text-right py-3 px-2 text-slate-400 font-semibold text-sm">Bookings</th>
                <th className="text-right py-3 px-2 text-slate-400 font-semibold text-sm">Seats</th>
              </tr>
            </thead>
            <tbody>
              {topFilms.map((film, index) => (
                <tr key={film.film_id} className="border-b border-slate-700/50 hover:bg-slate-700/30 transition">
                  <td className="py-3 px-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 text-white font-bold text-sm">
                      {index + 1}
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-3">
                      <div className="relative w-10 h-14 bg-slate-900 rounded overflow-hidden flex-shrink-0">
                        {film.image_url ? (
                          <Image
                            src={film.image_url}
                            alt={film.film_title}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Film className="w-5 h-5 text-slate-600" />
                          </div>
                        )}
                      </div>
                      <span className="text-white font-semibold text-sm">{film.film_title}</span>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span className="text-green-400 font-bold text-sm">
                      {formatCurrency(film.total_revenue)}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span className="text-blue-400 font-semibold text-sm">
                      {film.total_bookings}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span className="text-purple-400 font-semibold text-sm">
                      {film.total_seats_sold}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {topFilms.length > 0 && (
        <div className="mt-6 pt-4 border-t border-slate-700">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-slate-400 text-xs mb-1">Total Revenue</p>
              <p className="text-white font-bold">
                {formatCurrency(topFilms.reduce((sum, f) => sum + f.total_revenue, 0))}
              </p>
            </div>
            <div>
              <p className="text-slate-400 text-xs mb-1">Total Bookings</p>
              <p className="text-white font-bold">
                {topFilms.reduce((sum, f) => sum + f.total_bookings, 0)}
              </p>
            </div>
            <div>
              <p className="text-slate-400 text-xs mb-1">Total Seats</p>
              <p className="text-white font-bold">
                {topFilms.reduce((sum, f) => sum + f.total_seats_sold, 0)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
