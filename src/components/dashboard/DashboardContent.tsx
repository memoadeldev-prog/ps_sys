"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  Gamepad2,
  Coffee,
  DollarSign,
  Clock,
  Users,
  AlertTriangle,
} from "lucide-react";
import { formatCurrency, formatTime } from "@/lib/utils";
import DeviceGrid from "@/components/devices/DeviceGrid";
import { useNotifications } from "@/hooks/useNotifications";

interface DashboardStats {
  todayRevenue: number;
  activeSessions: number;
  cafeRevenue: number;
  totalSessions: number;
}

interface ActiveSession {
  _id: string;
  deviceNumber: number;
  deviceType: string;
  type: string;
  startTime: string;
  customerName?: string;
  orderTotal: number;
  sessionPrice: number;
}

interface StatCard {
  title: string;
  value: string;
  icon: React.ElementType;
  color: string;
  glow: string;
  bg: string;
}

function StatCard({ title, value, icon: Icon, color, glow, bg }: StatCard) {
  return (
    <div
      className="rounded-2xl p-5 flex items-center gap-4 animate-fade-up"
      style={{ background: bg, border: `1px solid ${color}30` }}
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: `${color}20`, boxShadow: `0 0 15px ${glow}` }}
      >
        <Icon size={24} style={{ color }} />
      </div>
      <div>
        <p className="text-gray-400 text-sm">{title}</p>
        <p className="text-white text-2xl font-bold">{value}</p>
      </div>
    </div>
  );
}

export default function DashboardContent() {
  const { socket } = useNotifications();

  const [stats, setStats] = useState<DashboardStats>({
    todayRevenue: 0,
    activeSessions: 0,
    cafeRevenue: 0,
    totalSessions: 0,
  });
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [reportsRes, sessionsRes] = await Promise.all([
        fetch("/api/reports?type=daily"),
        fetch("/api/sessions?status=ACTIVE"),
      ]);
      const reports = await reportsRes.json();
      const sessions = await sessionsRes.json();

      setStats({
        todayRevenue: reports.totalRevenue || 0,
        activeSessions: sessions.length || 0,
        cafeRevenue: reports.cafeRevenue || 0,
        totalSessions: reports.totalSessions || 0,
      });
      setActiveSessions(sessions);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // keep backup polling

    if (socket) {
      socket.on("sessions_updated", fetchData);
    }

    return () => {
      clearInterval(interval);
      if (socket) socket.off("sessions_updated", fetchData);
    };
  }, [fetchData, socket]);

  const statCards = [
    {
      title: "إيراد اليوم",
      value: formatCurrency(stats.todayRevenue),
      icon: DollarSign,
      color: "#10b981",
      glow: "rgba(16,185,129,0.4)",
      bg: "rgba(16,185,129,0.05)",
    },
    {
      title: "جلسات نشطة",
      value: `${stats.activeSessions}`,
      icon: Gamepad2,
      color: "#7c3aed",
      glow: "rgba(124,58,237,0.4)",
      bg: "rgba(124,58,237,0.05)",
    },
    {
      title: "مبيعات الكافيه",
      value: formatCurrency(stats.cafeRevenue),
      icon: Coffee,
      color: "#f59e0b",
      glow: "rgba(245,158,11,0.4)",
      bg: "rgba(245,158,11,0.05)",
    },
    {
      title: "إجمالي الجلسات",
      value: `${stats.totalSessions}`,
      icon: TrendingUp,
      color: "#3b82f6",
      glow: "rgba(59,130,246,0.4)",
      bg: "rgba(59,130,246,0.05)",
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      {/* Devices grid */}
      <div>
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Gamepad2 size={20} className="text-purple-400" />
          حالة الأجهزة
        </h3>
        <DeviceGrid onRefresh={fetchData} />
      </div>

      {/* Active sessions table */}
      {activeSessions.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Clock size={20} className="text-purple-400" />
            الجلسات النشطة
          </h3>
          <div className="rounded-2xl overflow-hidden glass border border-white/5">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/5 text-gray-400">
                    <th className="text-right py-3 px-4 font-medium">الجهاز</th>
                    <th className="text-right py-3 px-4 font-medium">النوع</th>
                    <th className="text-right py-3 px-4 font-medium">العميل</th>
                    <th className="text-right py-3 px-4 font-medium">وقت البدء</th>
                    <th className="text-right py-3 px-4 font-medium">الكافيه</th>
                  </tr>
                </thead>
                <tbody>
                  {activeSessions.map((s) => (
                    <tr key={s._id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                            style={{ background: s.deviceType === "PS5" ? "#7c3aed" : "#4f46e5" }}>
                            {s.deviceNumber}
                          </span>
                          <span className="text-gray-300">{s.deviceType}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 rounded-lg text-xs"
                          style={{ background: "rgba(124,58,237,0.15)", color: "#a78bfa" }}>
                          {s.type === "HOURLY" ? "ساعة" : s.type === "HALF_HOUR" ? "نصف ساعة" : "مفتوح"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-300">
                        <div className="flex items-center gap-1">
                          <Users size={14} className="text-gray-500" />
                          {s.customerName || "زائر"}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-400">{formatTime(s.startTime)}</td>
                      <td className="py-3 px-4 text-yellow-400">
                        {s.orderTotal > 0 ? formatCurrency(s.orderTotal) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSessions.length === 0 && (
        <div className="glass rounded-2xl p-8 text-center">
          <AlertTriangle size={32} className="text-gray-600 mx-auto mb-3" />
          <p className="text-gray-500">لا توجد جلسات نشطة حالياً</p>
        </div>
      )}
    </div>
  );
}
