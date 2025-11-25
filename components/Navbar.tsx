'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Film, LogOut, Menu, X, User, ChevronDown, LayoutDashboard, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import NotificationBell from './NotificationBell';
import supabase from '@/lib/supabaseClient';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, profile, setUser, setProfile, logout } = useAuthStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const checkUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUser(data.user);
        
        // Fetch FULL user profile from database and set to store
        const { data: userData, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', data.user.id)
          .single();
        
        if (userData && !error) {
          setProfile(userData);
        }
      }
    };

    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('🔄 Navbar auth event:', event);
        
        if (event === 'SIGNED_IN' && session?.user) {
          setUser(session.user);
          
          // Fetch FULL user profile and set to store
          const { data: userData, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .single();
          
          if (userData && !error) {
            setProfile(userData);
          }
        } else if (event === 'SIGNED_OUT') {
          // Auth listener handles logout
          logout();
          setIsLoggingOut(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [setUser, setProfile, logout]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    try {
      setIsLoggingOut(true);
      setIsDropdownOpen(false);
      
      // Only sign out from Supabase, auth listener will handle store cleanup
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      toast.success('Logout berhasil!');
      
      // Small delay to ensure auth state updates
      setTimeout(() => {
        router.push('/login');
      }, 100);
    } catch (error: any) {
      console.error('❌ Logout error:', error);
      toast.error(error.message || 'Logout gagal!');
      setIsLoggingOut(false);
    }
  };

  const getUserDisplayName = () => {
    if (!mounted) return '';
    if (profile?.name) return profile.name;
    if (user?.user_metadata?.full_name) return user.user_metadata.full_name;
    if (user?.email) return user.email.split('@')[0];
    return 'User';
  };

  const getUserAvatar = () => {
    return profile?.avatar_url || null;
  };

  const isAdmin = () => {
    return profile?.role === 'admin';
  };

  if (!mounted) {
    return null; // Prevent hydration mismatch
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900/80 backdrop-blur-lg border-b border-slate-700/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-2 rounded-lg group-hover:scale-110 transition">
              <Film className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <span className="text-lg sm:text-xl font-bold text-white hidden xs:block">
              Cinema<span className="text-purple-400">App</span>
            </span>
          </Link>

          {/* Right Side */}
          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                {/* Wishlist Button */}
                <Link
                  href="/wishlist"
                  className="p-2 hover:bg-slate-800/50 rounded-lg transition"
                  aria-label="Wishlist"
                >
                  <Heart className="w-6 h-6 text-slate-300 hover:text-red-400 transition" />
                </Link>

                {/* Notification Bell */}
                <NotificationBell />

                {/* User Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  disabled={isLoggingOut}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700 rounded-lg transition group disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {getUserAvatar() ? (
                    <img 
                      src={getUserAvatar()!} 
                      alt="Avatar" 
                      className="w-8 h-8 rounded-full object-cover border-2 border-purple-500"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <span className="text-sm font-medium text-white hidden sm:block">
                    {isLoggingOut ? 'Logging out...' : getUserDisplayName()}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                <AnimatePresence>
                  {isDropdownOpen && !isLoggingOut && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute right-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl overflow-hidden cursor-pointer"
                    >
                      {/* Menu berdasarkan role */}
                      {isAdmin() ? (
                        // Menu untuk Admin
                        <Link
                          href="/admin/dashboard"
                          onClick={() => setIsDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          Dashboard
                        </Link>
                      ) : (
                        // Menu untuk User biasa
                        <Link
                          href="/profile"
                          onClick={() => setIsDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition"
                        >
                          <User className="w-4 h-4" />
                          Profile
                        </Link>
                      )}
                      
                      {/* Logout button (sama untuk semua role) */}
                      <button
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-slate-700 hover:text-red-300 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <LogOut className="w-4 h-4" />
                        {isLoggingOut ? 'Logging out...' : 'Logout'}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-slate-300 hover:text-white transition"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-sm font-medium rounded-lg transition"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}