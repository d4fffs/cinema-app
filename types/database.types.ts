export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          name: string
          email: string
          role: 'user' | 'admin'
          avatar_url: string | null
          phone: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          email: string
          role?: 'user' | 'admin'
          avatar_url?: string | null
          phone?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          email?: string
          role?: 'user' | 'admin'
          avatar_url?: string | null
          phone?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      branches: {
        Row: {
          id: string
          name: string
          location: string
          address: string | null
          contact: string | null
          description: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          location: string
          address?: string | null
          contact?: string | null
          description?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          location?: string
          address?: string | null
          contact?: string | null
          description?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          created_at?: string
        }
      }
      films: {
        Row: {
          id: string
          title: string
          description: string | null
          duration: number
          price: number
          image_url: string | null
          trailer_url: string | null
          director: string | null
          film_cast: string[] | null
          release_date: string | null
          rating: 'SU' | 'R13+' | 'D17+' | 'R21+' | null
          category_id: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          duration: number
          price: number
          image_url?: string | null
          trailer_url?: string | null
          director?: string | null
          film_cast?: string[] | null
          release_date?: string | null
          rating?: 'SU' | 'R13+' | 'D17+' | 'R21+' | null
          category_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          duration?: number
          price?: number
          image_url?: string | null
          trailer_url?: string | null
          director?: string | null
          film_cast?: string[] | null
          release_date?: string | null
          rating?: 'SU' | 'R13+' | 'D17+' | 'R21+' | null
          category_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      film_schedules: {
        Row: {
          id: string
          film_id: string
          branch_id: string
          start_time: string
          end_time: string
          studio_number: number
          available_seats: number
          total_seats: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          film_id: string
          branch_id: string
          start_time: string
          end_time: string
          studio_number: number
          available_seats?: number
          total_seats?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          film_id?: string
          branch_id?: string
          start_time?: string
          end_time?: string
          studio_number?: number
          available_seats?: number
          total_seats?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      seats: {
        Row: {
          id: string
          film_schedule_id: string
          seat_code: string
          row_label: string
          seat_number: number
          status: 'available' | 'booked' | 'reserved'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          film_schedule_id: string
          seat_code: string
          row_label: string
          seat_number: number
          status?: 'available' | 'booked' | 'reserved'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          film_schedule_id?: string
          seat_code?: string
          row_label?: string
          seat_number?: number
          status?: 'available' | 'booked' | 'reserved'
          created_at?: string
          updated_at?: string
        }
      }
      bookings: {
        Row: {
          id: string
          booking_code: string
          user_id: string
          film_schedule_id: string
          seats: string[]
          total_seats: number
          total_price: number
          payment_status: 'pending' | 'paid' | 'cancelled' | 'refunded'
          payment_method: string | null
          qr_code: string | null
          booking_date: string
          payment_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          booking_code: string
          user_id: string
          film_schedule_id: string
          seats: string[]
          total_seats: number
          total_price: number
          payment_status?: 'pending' | 'paid' | 'cancelled' | 'refunded'
          payment_method?: string | null
          qr_code?: string | null
          booking_date?: string
          payment_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          booking_code?: string
          user_id?: string
          film_schedule_id?: string
          seats?: string[]
          total_seats?: number
          total_price?: number
          payment_status?: 'pending' | 'paid' | 'cancelled' | 'refunded'
          payment_method?: string | null
          qr_code?: string | null
          booking_date?: string
          payment_date?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      reviews: {
        Row: {
          id: string
          user_id: string
          film_id: string
          booking_id: string | null
          rating: number
          comment: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          film_id: string
          booking_id?: string | null
          rating: number
          comment?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          film_id?: string
          booking_id?: string | null
          rating?: number
          comment?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}