"use client";

import { useState } from "react";
import { X, Gamepad2, Search, Users } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

interface Device {
  _id: string;
  number: number;
  type: string;
  pricePerHour: number;
  halfHourPrice: number;
  matchPrice: number;
}

interface StartSessionModalProps {
  device: Device;
  onClose: () => void;
  onSuccess: () => void;
}

type SessionType = "HOURLY" | "HALF_HOUR" | "OPEN" | "MATCH";

export default function StartSessionModal({ device, onClose, onSuccess }: StartSessionModalProps) {
  const [sessionType, setSessionType] = useState<SessionType>("HOURLY");
  const [gameType, setGameType] = useState<string>("FIFA 24");
  const [customerPhone, setCustomerPhone] = useState("");
  const [foundCustomer, setFoundCustomer] = useState<{ _id: string; name: string; points: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const sessionTypes = [
    { value: "HOURLY" as SessionType, label: "ساعة", price: device.pricePerHour },
    { value: "HALF_HOUR" as SessionType, label: "نصف ساعة", price: device.halfHourPrice },
    { value: "OPEN" as SessionType, label: "وقت مفتوح", price: device.pricePerHour },
    { value: "MATCH" as SessionType, label: "ماتش", price: device.matchPrice },
  ];

  const commonGames = ["FIFA 24", "PES 21", "GTA V", "Crash", "Mortal Kombat", "Tekken 8", "أخرى"];

  async function searchCustomer() {
    if (!customerPhone.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/customers?q=${customerPhone}`);
      const data = await res.json();
      if (data.length > 0) setFoundCustomer(data[0]);
      else setFoundCustomer(null);
    } finally {
      setSearching(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: device._id,
          customerId: foundCustomer?._id,
          type: sessionType,
          gameType,
          pricePerHour: device.pricePerHour,
          matchPrice: device.matchPrice,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "فشل في بدء الجلسة");
        return;
      }
      onSuccess();
    } catch {
      setError("فشل في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-3xl p-6 animate-fade-up"
        style={{ background: "#13131f", border: "1px solid rgba(124,58,237,0.2)", boxShadow: "0 25px 50px rgba(0,0,0,0.5)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
              style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)" }}>
              {device.number}
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">بدء جلسة</h2>
              <p className="text-gray-500 text-sm">{device.type}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Session type */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">نوع الجلسة</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {sessionTypes.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setSessionType(type.value)}
                  className={cn(
                    "py-2.5 rounded-xl text-sm font-medium transition-all",
                    sessionType === type.value
                      ? "text-white"
                      : "text-gray-400 hover:text-white bg-white/5 hover:bg-white/8"
                  )}
                  style={sessionType === type.value ? {
                    background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
                    boxShadow: "0 0 15px rgba(124,58,237,0.3)",
                  } : {}}
                >
                  <div>{type.label}</div>
                  <div className="text-xs opacity-70">{formatCurrency(type.price)}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Game type */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">اللعبة</label>
            <select
              value={gameType}
              onChange={(e) => setGameType(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500 text-sm"
            >
              {commonGames.map(game => (
                <option key={game} value={game} className="bg-gray-900 text-white">{game}</option>
              ))}
            </select>
          </div>

          {/* Customer search */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              العميل (اختياري)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Users size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="رقم الهاتف أو الاسم"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pr-9 pl-3 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={searchCustomer}
                disabled={searching}
                className="px-3 rounded-xl bg-purple-600/20 border border-purple-600/30 text-purple-400 hover:bg-purple-600/30 transition-all"
              >
                <Search size={16} />
              </button>
            </div>
            {foundCustomer && (
              <div className="mt-2 p-2.5 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-between">
                <span className="text-green-400 text-sm font-medium">{foundCustomer.name}</span>
                <span className="text-gray-500 text-xs">{foundCustomer.points} نقطة</span>
              </div>
            )}
          </div>

          {/* Price summary */}
          <div className="p-3 rounded-xl bg-white/3 border border-white/5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">السعر المتوقع</span>
              <span className="text-white font-bold text-lg">
                {sessionType === "OPEN" || sessionType === "MATCH" ? "حسب الاستخدام" : formatCurrency(
                  sessionType === "HOURLY" ? device.pricePerHour : device.halfHourPrice
                )}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl text-gray-400 bg-white/5 hover:bg-white/8 transition-all font-medium">
              إلغاء
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 rounded-xl text-white font-bold transition-all disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #10b981, #059669)", boxShadow: "0 0 20px rgba(16,185,129,0.3)" }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  جاري البدء...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Gamepad2 size={16} />
                  بدء الجلسة
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
