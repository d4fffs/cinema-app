'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Film,
  MapPin,
  Calendar,
  Tags,
  Armchair,
  User,
  LogOut,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import supabase from '@/lib/supabaseClient';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/admin/dashboard' },
  { icon: Film, label: 'Films', href: '/admin/films' },
  { icon: MapPin, label: 'Branches', href: '/admin/branches' },
  { icon: Tags, label: 'Categories', href: '/admin/categories' },
  { icon: Calendar, label: 'Schedules', href: '/admin/schedules' },
  { icon: Armchair, label: 'Seats', href: '/admin/seats' },
];

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, setProfile } = useAuthStore();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // ✅ Fetch profile setiap kali user berubah atau belum ada profile
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) {
        console.log('❌ No user found in AdminSidebar');
        return;
      }
      
      console.log('👤 User in AdminSidebar:', user);
      console.log('📋 Current profile:', profile);
      
      // Skip jika profile sudah ada dan match dengan user ID
      if (profile && profile.id === user.id) {
        console.log('✅ Profile already loaded');
        return;
      }

      try {
        console.log('🔄 Fetching profile for user:', user.id);
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error) {
          console.error('❌ Failed to fetch profile:', error);
          return;
        }

        if (data) {
          console.log('✅ Profile fetched:', data);
          setProfile(data);
        }
      } catch (err) {
        console.error('❌ Error fetching profile:', err);
      }
    };

    fetchProfile();
  }, [user, profile, setProfile]);

  // Close drawer when route changes (only if open)
  useEffect(() => {
    if (isOpen) {
      onClose();
    }
  }, [pathname]); // Remove onClose from dependencies to avoid unnecessary calls

  const handleLogout = async () => {
    if (isLoggingOut) return;

    try {
      setIsLoggingOut(true);
      
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      useAuthStore.getState().logout();

      toast.success('Logged out successfully');
      router.push('/login');
    } catch (error: any) {
      console.error('Logout error:', error);
      toast.error(error.message || 'Failed to logout');
      setIsLoggingOut(false);
    }
  };

  const SidebarContent = () => (
    <>
      {/* Header */}
      <div className="flex-shrink-0 p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-2 rounded-lg">
            <Film className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">ADMIN PANEL</h2>
            <p className="text-xs text-slate-400">Cinema Management</p>
          </div>
        </div>
      </div>

      {/* Menu */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition cursor-pointer ${
                isActive
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Profile Section */}
      <div className="flex-shrink-0 p-4 border-t border-slate-700">
        <Link 
          href="/admin/profile"
          className="flex items-center gap-3 mb-3 p-2 rounded-lg hover:bg-slate-800 transition group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 p-0.5 flex-shrink-0">
            <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden flex items-center justify-center">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.name || 'Admin'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-5 h-5 text-slate-400" />
              )}
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate group-hover:text-purple-400 transition">
              {profile?.name || user?.email?.split('@')[0] || 'Admin'}
            </p>
            <p className="text-xs text-slate-400 truncate">
              @{user?.email?.split('@')[0] || 'admin'}
            </p>
          </div>
        </Link>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-600/10 hover:text-red-300 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span className="font-medium">
            {isLoggingOut ? 'Logging out...' : 'Logout'}
          </span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Overlay - Mobile only */}
      {isOpen && (
        <div
          onClick={onClose}
          className="lg:hidden fixed inset-0 top-16 bg-black/50 z-30 backdrop-blur-sm"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 bottom-0 w-64 bg-slate-900 border-r border-slate-800 flex flex-col
          
          /* Mobile: Drawer dari bawah navbar */
          top-16 lg:top-0
          
          /* Z-index: Below navbar (50), above overlay (30) */
          z-40
          
          /* Animation */
          transition-transform duration-300 ease-in-out lg:transition-none
          
          /* Visibility */
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <SidebarContent />
      </aside>
    </>
  );
}