"use client";

import { useState } from "react";
import { useSidebar } from "./SidebarContext";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard,
  Gamepad2,
  Clock,
  Coffee,
  Users,
  BarChart3,
  UserCog,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  Receipt,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "لوحة التحكم", icon: LayoutDashboard },
  { href: "/devices", label: "الأجهزة", icon: Gamepad2 },
  { href: "/sessions", label: "الجلسات النشطة", icon: Clock },
  { href: "/invoices", label: "الفواتير السابقة", icon: Receipt },
  { href: "/cafe", label: "الكافيه", icon: Coffee },
  { href: "/customers", label: "العملاء", icon: Users },
  { href: "/reports", label: "التقارير", icon: BarChart3 },
  { href: "/users", label: "المستخدمون", icon: UserCog },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen } = useSidebar();

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={cn(
        "flex items-center gap-3 p-5 border-b border-white/5",
        collapsed && "justify-center"
      )}>
        <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center animate-pulse-glow"
          style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)" }}>
          <Gamepad2 size={22} className="text-white" />
        </div>
        {!collapsed && (
          <div>
            <h1 className="text-sm font-bold text-white leading-tight">PS Cafe</h1>
            <p className="text-xs text-gray-500">نظام الإدارة</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.filter(item => {
          if ((item.href === "/users" || item.href === "/invoices") && !isAdmin) return false;
          return true;
        }).map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                collapsed && "justify-center px-2",
                isActive
                  ? "text-white"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              )}
              style={isActive ? {
                background: "linear-gradient(135deg, rgba(124, 58, 237, 0.3), rgba(79, 70, 229, 0.2))",
                border: "1px solid rgba(124, 58, 237, 0.4)",
                boxShadow: "0 0 15px rgba(124, 58, 237, 0.15)",
              } : {}}
              title={collapsed ? item.label : undefined}
            >
              <Icon size={18} className={cn(isActive ? "text-purple-400" : "")} />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && isActive && (
                <span className="mr-auto w-2 h-2 rounded-full bg-purple-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-white/5">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className={cn(
            "flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200",
            collapsed && "justify-center px-2"
          )}
          title={collapsed ? "تسجيل الخروج" : undefined}
        >
          <LogOut size={18} />
          {!collapsed && <span>تسجيل الخروج</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col fixed right-0 top-0 h-full border-l border-white/5 transition-all duration-300 z-30 no-print",
          collapsed ? "w-16" : "w-60"
        )}
        style={{ background: "#13131f" }}
      >
        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -left-3 top-6 w-6 h-6 rounded-full bg-purple-600 border-2 border-gray-950 flex items-center justify-center hover:bg-purple-500 transition-colors z-10"
        >
          <ChevronLeft size={12} className={cn("text-white transition-transform", collapsed && "rotate-180")} />
        </button>
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={cn(
          "lg:hidden fixed right-0 top-0 h-full w-64 border-l border-white/5 transition-transform duration-300 z-50 no-print",
          mobileOpen ? "translate-x-0" : "translate-x-full"
        )}
        style={{ background: "#13131f" }}
      >
        <button
          onClick={() => setMobileOpen(false)}
          className="absolute left-3 top-3 p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
        >
          <X size={20} />
        </button>
        <SidebarContent />
      </aside>

      {/* Mobile menu button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 right-4 z-30 p-2.5 rounded-xl bg-purple-600 text-white shadow-lg no-print"
        style={{ boxShadow: "0 0 15px rgba(124, 58, 237, 0.5)" }}
      >
        <Menu size={20} />
      </button>
    </>
  );
}
