"use client";

import { useState, useEffect, useCallback } from "react";
import { Clock, Gamepad2, Users, Calendar, AlertTriangle } from "lucide-react";
import { formatCurrency, formatTime, formatDate, formatDuration } from "@/lib/utils";

interface Session {
  _id: string;
  deviceNumber: number;
  deviceType: string;
  type: "HOURLY" | "HALF_HOUR" | "OPEN";
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  startTime: string;
  endTime?: string;
  durationMinutes?: number;
  customerName?: string;
  totalAmount: number;
  sessionPrice: number;
  orderTotal: number;
  discount: number;
  createdAt: string;
}

export default function SessionsContent() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "COMPLETED">("ALL");

  const fetchSessions = useCallback(async () => {
    try {
      const res = await fetch("/api/sessions"); // default limits to 50
      const data = await res.json();
      setSessions(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const filteredSessions = sessions.filter(
    (s) => filter === "ALL" || s.status === filter
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button
          onClick={() => setFilter("ALL")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === "ALL" ? "bg-purple-600 text-white" : "glass text-gray-400 hover:text-white"}`}
        >
          الكل
        </button>
        <button
          onClick={() => setFilter("ACTIVE")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === "ACTIVE" ? "bg-red-500 text-white" : "glass text-gray-400 hover:text-white"}`}
        >
          نشطة
        </button>
        <button
          onClick={() => setFilter("COMPLETED")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === "COMPLETED" ? "bg-green-500 text-white" : "glass text-gray-400 hover:text-white"}`}
        >
          مكتملة
        </button>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 text-gray-400">
                <th className="text-right py-3 px-4 font-medium">الجهاز</th>
                <th className="text-right py-3 px-4 font-medium">العميل</th>
                <th className="text-right py-3 px-4 font-medium">الوقت</th>
                <th className="text-right py-3 px-4 font-medium">المدة</th>
                <th className="text-right py-3 px-4 font-medium">التفاصيل المالية</th>
                <th className="text-right py-3 px-4 font-medium">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {filteredSessions.map((s) => (
                <tr key={s._id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-xs"
                        style={{ background: s.deviceType === "PS5" ? "linear-gradient(135deg, #7c3aed, #4f46e5)" : "linear-gradient(135deg, #4f46e5, #3730a3)" }}>
                        {s.deviceNumber}
                      </span>
                      <span className="text-gray-300">{s.deviceType}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-300">
                    <div className="flex items-center gap-1.5">
                      <Users size={14} className="text-gray-500" />
                      {s.customerName || "زائر"}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-gray-300 text-xs flex items-center gap-1">
                        <Calendar size={10} /> {formatDate(s.startTime)}
                      </span>
                      <span className="text-gray-400 text-xs flex items-center gap-1">
                        <Clock size={10} /> {formatTime(s.startTime)}
                        {s.endTime && ` - ${formatTime(s.endTime)}`}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-300">
                    {s.durationMinutes ? formatDuration(s.durationMinutes) : "جاري..."}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-col gap-0.5 text-xs">
                      <span className="text-white font-bold text-sm">
                        {formatCurrency(s.totalAmount)}
                      </span>
                      {s.orderTotal > 0 && <span className="text-yellow-400">كافيه: {formatCurrency(s.orderTotal)}</span>}
                      {s.discount > 0 && <span className="text-red-400">خصم: {s.discount}</span>}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-lg text-xs font-bold ${
                      s.status === "ACTIVE" ? "bg-red-500/20 text-red-400" :
                      s.status === "COMPLETED" ? "bg-green-500/20 text-green-400" :
                      "bg-gray-500/20 text-gray-400"
                    }`}>
                      {s.status === "ACTIVE" ? "نشطة" : s.status === "COMPLETED" ? "مكتملة" : "ملغاة"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredSessions.length === 0 && (
          <div className="text-center py-12">
            <AlertTriangle size={48} className="mx-auto mb-3 text-gray-700" />
            <p className="text-gray-500">لا توجد جلسات</p>
          </div>
        )}
      </div>
    </div>
  );
}
