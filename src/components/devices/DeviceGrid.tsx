"use client";

import { useState, useEffect, useCallback } from "react";
import { Gamepad2, Wrench, Play, Square, ArrowLeftRight, Plus } from "lucide-react";
import { cn, formatCurrency, getElapsedMinutes, formatDuration } from "@/lib/utils";
import StartSessionModal from "@/components/sessions/StartSessionModal";
import EndSessionModal from "@/components/sessions/EndSessionModal";
import { useNotifications } from "@/hooks/useNotifications";

interface Device {
  _id: string;
  number: number;
  type: "PS4" | "PS5";
  status: "AVAILABLE" | "BUSY" | "MAINTENANCE";
  pricePerHour: number;
  halfHourPrice: number;
  matchPrice: number;
}

interface ActiveSession {
  _id: string;
  startTime: string;
  type: string;
  customerName?: string;
  orderTotal: number;
  sessionPrice: number;
}

function DeviceTimer({ startTime }: { startTime: string }) {
  const [elapsed, setElapsed] = useState(getElapsedMinutes(startTime));

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(getElapsedMinutes(startTime));
    }, 60000);
    return () => clearInterval(interval);
  }, [startTime]);

  return (
    <span className="text-red-400 font-mono font-bold text-lg">
      {formatDuration(elapsed)}
    </span>
  );
}

interface DeviceCardProps {
  device: Device;
  session?: ActiveSession;
  onAction: () => void;
}

function DeviceCard({ device, session, onAction }: DeviceCardProps) {
  const [showStart, setShowStart] = useState(false);
  const [showEnd, setShowEnd] = useState(false);

  const isPS5 = device.type === "PS5";
  const statusConfig = {
    AVAILABLE: { label: "متاح", className: "status-available" },
    BUSY: { label: "مشغول", className: "status-busy" },
    MAINTENANCE: { label: "صيانة", className: "status-maintenance" },
  };

  const status = statusConfig[device.status];

  async function toggleMaintenance() {
    const newStatus = device.status === "MAINTENANCE" ? "AVAILABLE" : "MAINTENANCE";
    await fetch(`/api/devices/${device._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    onAction();
  }

  return (
    <>
      <div
        className={cn(
          "rounded-2xl p-4 transition-all duration-300 group",
          device.status === "BUSY" && "animate-pulse-glow"
        )}
        style={{
          background: device.status === "BUSY"
            ? "linear-gradient(135deg, rgba(239,68,68,0.08), rgba(220,38,38,0.04))"
            : device.status === "MAINTENANCE"
            ? "rgba(234,179,8,0.05)"
            : "rgba(16,185,129,0.05)",
          border: device.status === "BUSY"
            ? "1px solid rgba(239,68,68,0.3)"
            : device.status === "MAINTENANCE"
            ? "1px solid rgba(234,179,8,0.3)"
            : "1px solid rgba(16,185,129,0.2)",
        }}
      >
        {/* Device header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
              style={{ background: isPS5 ? "linear-gradient(135deg, #7c3aed, #4f46e5)" : "linear-gradient(135deg, #4f46e5, #3730a3)" }}
            >
              {device.number}
            </div>
            <div>
              <p className="text-white font-bold text-sm">{device.type}</p>
              <p className="text-gray-500 text-xs">{formatCurrency(device.pricePerHour)}/س</p>
            </div>
          </div>
          <span className={cn("text-xs px-2 py-1 rounded-lg font-medium", status.className)}>
            {status.label}
          </span>
        </div>

        {/* Session info */}
        {device.status === "BUSY" && session && (
          <div className="mb-3 p-2 rounded-xl bg-white/3 border border-white/5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-gray-400 text-xs">الوقت</span>
              <DeviceTimer startTime={session.startTime} />
            </div>
            {session.customerName && (
              <p className="text-gray-300 text-xs truncate">{session.customerName}</p>
            )}
            {session.orderTotal > 0 && (
              <p className="text-yellow-400 text-xs mt-1">
                كافيه: {formatCurrency(session.orderTotal)}
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-auto">
          {device.status === "AVAILABLE" && (
            <button
              id={`start-session-${device.number}`}
              onClick={() => setShowStart(true)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium text-white transition-all hover:brightness-110"
              style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
            >
              <Play size={13} />
              بدء
            </button>
          )}

          {device.status === "BUSY" && (
            <>
              <button
                id={`end-session-${device.number}`}
                onClick={() => setShowEnd(true)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium text-white transition-all hover:brightness-110"
                style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)" }}
              >
                <Square size={13} />
                إنهاء
              </button>
              <button
                id={`add-order-${device.number}`}
                onClick={() => setShowEnd(true)}
                className="p-2 rounded-xl text-yellow-400 hover:bg-yellow-400/10 transition-all border border-yellow-400/20"
                title="إضافة طلب"
              >
                <Plus size={14} />
              </button>
            </>
          )}

          <button
            onClick={toggleMaintenance}
            className={cn(
              "p-2 rounded-xl transition-all",
              device.status === "MAINTENANCE"
                ? "text-yellow-400 bg-yellow-400/10 border border-yellow-400/30"
                : "text-gray-500 hover:text-yellow-400 hover:bg-yellow-400/5 border border-white/5"
            )}
            title="صيانة"
          >
            <Wrench size={14} />
          </button>
        </div>
      </div>

      {/* Modals */}
      {showStart && (
        <StartSessionModal
          device={device}
          onClose={() => setShowStart(false)}
          onSuccess={() => { setShowStart(false); onAction(); }}
        />
      )}
      {showEnd && session && (
        <EndSessionModal
          sessionId={session._id}
          device={device}
          onClose={() => setShowEnd(false)}
          onSuccess={() => { setShowEnd(false); onAction(); }}
        />
      )}
    </>
  );
}

export default function DeviceGrid({ onRefresh }: { onRefresh?: () => void }) {
  const { socket } = useNotifications();
  const [devices, setDevices] = useState<Device[]>([]);
  const [sessions, setSessions] = useState<Record<string, ActiveSession>>({});
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [devRes, sessRes] = await Promise.all([
        fetch("/api/devices"),
        fetch("/api/sessions?status=ACTIVE"),
      ]);
      const devData = await devRes.json();
      const sessData: ActiveSession[] = await sessRes.json();

      setDevices(devData);

      // Map sessions by deviceId via deviceNumber matching
      const sessMap: Record<string, ActiveSession> = {};
      // We need device list to match; use a different approach
      for (const sess of sessData) {
        // Find device by number
        const dev = devData.find((d: Device) => d.number === (sess as unknown as { deviceNumber: number }).deviceNumber);
        if (dev) sessMap[dev._id] = sess;
      }
      setSessions(sessMap);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAction = useCallback(() => {
    fetchData();
    onRefresh?.();
  }, [fetchData, onRefresh]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    
    if (socket) {
      socket.on("sessions_updated", fetchData);
    }
    
    return () => {
      clearInterval(interval);
      if (socket) socket.off("sessions_updated", fetchData);
    };
  }, [fetchData, socket]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-40 rounded-2xl bg-white/3 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
      {devices.map((device) => (
        <DeviceCard
          key={device._id}
          device={device}
          session={sessions[device._id]}
          onAction={handleAction}
        />
      ))}
      {devices.length === 0 && (
        <div className="col-span-full text-center py-12 text-gray-500">
          <Gamepad2 size={48} className="mx-auto mb-3 opacity-30" />
          <p>لا توجد أجهزة. أضف أجهزة من صفحة الإدارة.</p>
        </div>
      )}
    </div>
  );
}
