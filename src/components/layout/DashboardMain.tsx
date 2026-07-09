"use client";

import { useSidebar } from "./SidebarContext";

export default function DashboardMain({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();
  
  return (
    <main className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${collapsed ? 'lg:mr-16' : 'lg:mr-60'}`}>
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </main>
  );
}
