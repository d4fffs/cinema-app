'use client';

import AdminSidebar from '@/components/AdminSidebar';
import AdminNavbar from '@/components/AdminNavbar';
import { ReactNode, useState } from 'react';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    console.log('Toggle sidebar, current state:', isSidebarOpen);
    setIsSidebarOpen(!isSidebarOpen);
  };

  const closeSidebar = () => {
    console.log('Close sidebar');
    setIsSidebarOpen(false);
  };

  return (
    <div className="h-screen overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Navbar - Mobile only */}
      <AdminNavbar onMenuToggle={toggleSidebar} isSidebarOpen={isSidebarOpen} />

      {/* Sidebar - Fixed di desktop, Drawer di mobile */}
      <AdminSidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      {/* Main Content */}
      <main className="
        overflow-y-auto overflow-x-hidden
        /* Mobile: Below navbar, height minus navbar */
        h-[calc(100vh-4rem)] lg:h-screen
        mt-16 lg:mt-0
        /* Desktop: Beside sidebar */
        lg:ml-64
        p-4 sm:p-6 lg:p-8
      ">
        <div className="max-w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
