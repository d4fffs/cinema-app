'use client';

import { Menu, X } from 'lucide-react';

interface AdminNavbarProps {
  onMenuToggle: () => void;
  isSidebarOpen: boolean;
}

export default function AdminNavbar({ onMenuToggle, isSidebarOpen }: AdminNavbarProps) {
  return (
    <nav className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-slate-900 border-b border-slate-800 z-50 flex items-center px-4">
      {/* Menu Button */}
      <button
        onClick={onMenuToggle}
        className="p-2 hover:bg-slate-800 rounded-lg transition text-white cursor-pointer"
        aria-label="Toggle menu"
      >
        {isSidebarOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <Menu className="w-6 h-6" />
        )}
      </button>

      {/* Logo/Brand (Optional - bisa kosong sesuai permintaan) */}
      <div className="flex-1 flex items-center justify-center">
        {/* Kosong sesuai permintaan */}
      </div>

      {/* Right side placeholder */}
      <div className="w-10"></div>
    </nav>
  );
}
