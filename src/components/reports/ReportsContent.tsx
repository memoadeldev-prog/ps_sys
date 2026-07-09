"use client";

import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { formatCurrency } from "@/lib/utils";
import { Calendar, TrendingUp, Gamepad2, Coffee, DollarSign, Download } from "lucide-react";
import { useSession } from "next-auth/react";
import * as XLSX from "xlsx";

export default function ReportsContent() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const [type, setType] = useState<"daily" | "monthly">("daily");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const exportToExcel = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();

    const summaryData = [
      { "نوع الإيراد": "إجمالي الإيرادات", "المبلغ": data.totalRevenue },
      { "نوع الإيراد": "إيرادات الجلسات", "المبلغ": data.sessionRevenue },
      { "نوع الإيراد": "إيرادات الكافيه", "المبلغ": data.cafeRevenue },
      { "نوع الإيراد": "عدد الجلسات", "المبلغ": data.totalSessions },
    ];
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "الملخص");

    if (data.topProducts && data.topProducts.length > 0) {
      const formattedProducts = data.topProducts.map((p: any) => ({
        "المنتج": p.name,
        "الكمية": p.qty,
        "الإيراد": p.revenue,
      }));
      const wsProducts = XLSX.utils.json_to_sheet(formattedProducts);
      XLSX.utils.book_append_sheet(wb, wsProducts, "المنتجات");
    }

    if (data.topDevices && data.topDevices.length > 0) {
      const formattedDevices = data.topDevices.map((d: any) => ({
        "الجهاز": `جهاز #${d.deviceNumber}`,
        "الجلسات": d.count,
        "الإيراد": d.revenue,
      }));
      const wsDevices = XLSX.utils.json_to_sheet(formattedDevices);
      XLSX.utils.book_append_sheet(wb, wsDevices, "الأجهزة");
    }

    XLSX.writeFile(wb, `تقرير-الأرباح-${date}.xlsx`);
  };

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?type=${type}&date=${date}`);
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [type, date]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between glass p-4 rounded-2xl">
        <div className="flex gap-2">
          <button
            onClick={() => setType("daily")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${type === "daily" ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"}`}
          >
            يومي
          </button>
          <button
            onClick={() => setType("monthly")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${type === "monthly" ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"}`}
          >
            شهري
          </button>
        </div>
        <div className="flex items-center gap-2 relative">
          <Calendar size={18} className="absolute right-3 text-purple-400" />
          <input
            type={type === "daily" ? "date" : "month"}
            value={type === "daily" ? date : date.substring(0, 7)}
            onChange={(e) => setDate(type === "daily" ? e.target.value : `${e.target.value}-01`)}
            className="bg-white/5 border border-white/10 rounded-xl py-2 pr-10 pl-4 text-white focus:outline-none focus:border-purple-500"
          />
        </div>
        {isAdmin && (
          <button
            onClick={exportToExcel}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all bg-green-600/20 text-green-400 hover:bg-green-600/30 border border-green-500/30 ml-auto sm:ml-0"
          >
            <Download size={16} />
            تصدير إلى Excel
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-strong p-5 rounded-2xl border border-green-500/30">
          <p className="text-gray-400 text-sm mb-1">إجمالي الإيرادات</p>
          <p className="text-3xl font-bold text-green-400 flex items-center gap-2">
            <DollarSign size={24} />
            {formatCurrency(data.totalRevenue)}
          </p>
        </div>
        <div className="glass p-5 rounded-2xl">
          <p className="text-gray-400 text-sm mb-1">إيرادات الجلسات</p>
          <p className="text-2xl font-bold text-white flex items-center gap-2">
            <Gamepad2 size={20} className="text-purple-400" />
            {formatCurrency(data.sessionRevenue)}
          </p>
        </div>
        <div className="glass p-5 rounded-2xl">
          <p className="text-gray-400 text-sm mb-1">إيرادات الكافيه</p>
          <p className="text-2xl font-bold text-white flex items-center gap-2">
            <Coffee size={20} className="text-yellow-400" />
            {formatCurrency(data.cafeRevenue)}
          </p>
        </div>
        <div className="glass p-5 rounded-2xl">
          <p className="text-gray-400 text-sm mb-1">عدد الجلسات</p>
          <p className="text-2xl font-bold text-white flex items-center gap-2">
            <TrendingUp size={20} className="text-blue-400" />
            {data.totalSessions} جلسة
          </p>
        </div>
      </div>

      {/* Charts */}
      {type === "daily" && data.hourlyData && data.hourlyData.length > 0 && (
        <div className="glass p-6 rounded-2xl">
          <h3 className="text-white font-bold mb-6">المبيعات على مدار اليوم</h3>
          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.hourlyData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="hour" stroke="#4b5563" />
                <YAxis stroke="#4b5563" />
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff', borderRadius: '12px' }}
                  itemStyle={{ color: '#a78bfa' }}
                />
                <Area type="monotone" dataKey="revenue" name="الإيراد (ج.م)" stroke="#7c3aed" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Top Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass p-6 rounded-2xl">
          <h3 className="text-white font-bold mb-4 flex items-center gap-2">
            <Gamepad2 size={18} className="text-purple-400" /> الأجهزة الأكثر دخلاً
          </h3>
          <div className="space-y-3">
            {data.topDevices.map((d: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-md bg-purple-600/20 text-purple-400 flex items-center justify-center font-bold text-xs">{i+1}</span>
                  <span className="text-white">جهاز #{d.deviceNumber}</span>
                </div>
                <div className="text-right">
                  <p className="text-green-400 font-bold">{formatCurrency(d.revenue)}</p>
                  <p className="text-gray-500 text-xs">{d.count} جلسة</p>
                </div>
              </div>
            ))}
            {data.topDevices.length === 0 && <p className="text-gray-500 text-center py-4">لا توجد بيانات كافية</p>}
          </div>
        </div>

        <div className="glass p-6 rounded-2xl">
          <h3 className="text-white font-bold mb-4 flex items-center gap-2">
            <Coffee size={18} className="text-yellow-400" /> أكثر المنتجات مبيعاً
          </h3>
          <div className="space-y-3">
            {data.topProducts.map((p: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-md bg-yellow-400/20 text-yellow-400 flex items-center justify-center font-bold text-xs">{i+1}</span>
                  <span className="text-white">{p.name}</span>
                </div>
                <div className="text-right">
                  <p className="text-yellow-400 font-bold">{p.qty} قطعة</p>
                  <p className="text-gray-500 text-xs">{formatCurrency(p.revenue)}</p>
                </div>
              </div>
            ))}
            {data.topProducts.length === 0 && <p className="text-gray-500 text-center py-4">لا توجد بيانات كافية</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
