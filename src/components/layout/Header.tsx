"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Bell, UserCircle, Menu } from "lucide-react";
import { useSidebar } from "./SidebarContext";

interface HeaderProps {
  title: string;
}

export default function Header({ title }: HeaderProps) {
  const { data: session } = useSession();
  const [showNotifications, setShowNotifications] = useState(false);
  const { setMobileOpen } = useSidebar();

  const roleLabel: Record<string, string> = {
    ADMIN: "مدير النظام",
    CASHIER: "كاشير",
    EMPLOYEE: "موظف",
  };

  return (
    <header
      className="h-16 flex items-center justify-between px-4 sm:px-6 border-b border-white/5 no-print relative z-30"
      style={{ background: "rgba(19, 19, 31, 0.9)", backdropFilter: "blur(10px)" }}
    >
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden p-2 -mr-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
        >
          <Menu size={24} />
        </button>
        <h2 className="text-lg sm:text-xl font-bold text-white">{title}</h2>
      </div>

      <div className="flex items-center gap-3">
        {/* Notification bell */}
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <Bell size={20} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
          </button>
          
          {showNotifications && (
            <div className="absolute left-0 mt-2 w-72 bg-[#13131f] border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
              <div className="p-3 border-b border-white/10 text-white font-bold">
                الإشعارات
              </div>
              <div className="max-h-64 overflow-y-auto p-2">
                <div className="p-3 bg-white/5 rounded-lg mb-2 text-sm text-gray-300 border border-white/5">
                  <p className="font-bold text-white mb-1">تنبيه النظام</p>
                  <p>لا توجد إشعارات جديدة في الوقت الحالي.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User info */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl glass">
          <UserCircle size={20} className="text-purple-400" />
          <div className="hidden sm:block text-right">
            <p className="text-sm font-medium text-white leading-tight">
              {session?.user?.name || "المستخدم"}
            </p>
            <p className="text-xs text-gray-500">
              {roleLabel[session?.user?.role || ""] || session?.user?.role}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
