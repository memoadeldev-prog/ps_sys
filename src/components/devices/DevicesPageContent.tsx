"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Gamepad2, Trash2, Edit2, Check, X } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import DeviceGrid from "@/components/devices/DeviceGrid";

interface Device {
  _id: string;
  number: number;
  type: "PS4" | "PS5";
  status: "AVAILABLE" | "BUSY" | "MAINTENANCE";
  pricePerHour: number;
  halfHourPrice: number;
  matchPrice: number;
}

export default function DevicesPageContent() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ number: "", type: "PS5", pricePerHour: "80", halfHourPrice: "45", matchPrice: "20" });
  const [loading, setLoading] = useState(false);

  const fetchDevices = useCallback(async () => {
    const res = await fetch("/api/devices");
    const data = await res.json();
    setDevices(data);
  }, []);

  useEffect(() => { fetchDevices(); }, [fetchDevices]);

  async function addDevice(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/devices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        number: Number(form.number),
        type: form.type,
        pricePerHour: Number(form.pricePerHour),
        halfHourPrice: Number(form.halfHourPrice),
        matchPrice: Number(form.matchPrice),
      }),
    });
    setShowAdd(false);
    setForm({ number: "", type: "PS5", pricePerHour: "80", halfHourPrice: "45", matchPrice: "20" });
    setLoading(false);
    fetchDevices();
  }

  async function deleteDevice(id: string) {
    if (!confirm("هل أنت متأكد من حذف هذا الجهاز؟")) return;
    await fetch(`/api/devices/${id}`, { method: "DELETE" });
    fetchDevices();
  }

  return (
    <div className="space-y-6">
      {/* Header actions */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-white font-bold text-lg">{devices.length} جهاز مسجل</h3>
          <p className="text-gray-500 text-sm">
            متاح: {devices.filter(d => d.status === "AVAILABLE").length} |
            مشغول: {devices.filter(d => d.status === "BUSY").length} |
            صيانة: {devices.filter(d => d.status === "MAINTENANCE").length}
          </p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-medium transition-all"
          style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)", boxShadow: "0 0 15px rgba(124,58,237,0.3)" }}
        >
          <Plus size={18} />
          إضافة جهاز
        </button>
      </div>

      {/* Add device form */}
      {showAdd && (
        <div className="glass-strong rounded-2xl p-5 animate-fade-up">
          <h4 className="text-white font-medium mb-4">بيانات الجهاز الجديد</h4>
          <form onSubmit={addDevice} className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div>
              <label className="text-gray-400 text-xs mb-1 block">رقم الجهاز</label>
              <input
                type="number"
                value={form.number}
                onChange={e => setForm({ ...form, number: e.target.value })}
                required
                min={1}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">النوع</label>
              <select
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500"
              >
                <option className="bg-gray-900 text-white" value="PS5">PS5</option>
                <option className="bg-gray-900 text-white" value="PS4">PS4</option>
              </select>
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">سعر الساعة (ج.م)</label>
              <input
                type="number"
                value={form.pricePerHour}
                onChange={e => setForm({ ...form, pricePerHour: e.target.value })}
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">سعر نصف ساعة (ج.م)</label>
              <input
                type="number"
                value={form.halfHourPrice}
                onChange={e => setForm({ ...form, halfHourPrice: e.target.value })}
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">سعر الماتش (ج.م)</label>
              <input
                type="number"
                value={form.matchPrice}
                onChange={e => setForm({ ...form, matchPrice: e.target.value })}
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div className="col-span-2 md:col-span-5 flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 rounded-xl text-white font-medium transition-all"
                style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
              >
                {loading ? "جاري الإضافة..." : "إضافة الجهاز"}
              </button>
              <button type="button" onClick={() => setShowAdd(false)} className="px-6 py-2.5 rounded-xl text-gray-400 bg-white/5 hover:bg-white/8 transition-all">
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Devices live grid */}
      <DeviceGrid onRefresh={fetchDevices} />

      {/* Devices table */}
      <div>
        <h3 className="text-white font-bold mb-3">قائمة الأجهزة</h3>
        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 text-gray-400">
                <th className="text-right py-3 px-4 font-medium">الرقم</th>
                <th className="text-right py-3 px-4 font-medium">النوع</th>
                <th className="text-right py-3 px-4 font-medium">الحالة</th>
                <th className="text-right py-3 px-4 font-medium">سعر الساعة</th>
                <th className="text-right py-3 px-4 font-medium">نصف ساعة</th>
                <th className="text-right py-3 px-4 font-medium">الماتش</th>
                <th className="text-right py-3 px-4 font-medium">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {devices.map(device => (
                <tr key={device._id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Gamepad2 size={16} className="text-purple-400" />
                      <span className="text-white font-medium">#{device.number}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 rounded-lg text-xs font-bold"
                      style={{ background: device.type === "PS5" ? "rgba(124,58,237,0.2)" : "rgba(79,70,229,0.2)", color: device.type === "PS5" ? "#a78bfa" : "#818cf8" }}>
                      {device.type}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-lg text-xs ${device.status === "AVAILABLE" ? "status-available" : device.status === "BUSY" ? "status-busy" : "status-maintenance"}`}>
                      {device.status === "AVAILABLE" ? "متاح" : device.status === "BUSY" ? "مشغول" : "صيانة"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-300">{formatCurrency(device.pricePerHour)}</td>
                  <td className="py-3 px-4 text-gray-300">{formatCurrency(device.halfHourPrice)}</td>
                  <td className="py-3 px-4 text-gray-300">{formatCurrency(device.matchPrice)}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => deleteDevice(device._id)}
                      className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-400/10 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
