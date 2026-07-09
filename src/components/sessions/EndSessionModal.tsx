"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { X, Plus, Minus, Printer, Square, Coffee } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import { formatCurrency, formatTime, getElapsedMinutes, formatDuration } from "@/lib/utils";
import { useSession } from "next-auth/react";

interface Device {
  _id: string;
  number: number;
  type: string;
}

interface Product {
  _id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
}

interface OrderItem {
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface SessionData {
  _id: string;
  startTime: string;
  type: string;
  gameType?: string;
  customerName?: string;
  sessionPrice: number;
  pricePerHour: number;
  orderItems: OrderItem[];
  orderTotal: number;
  totalAmount: number;
  discount: number;
  discountType: string;
  matchPrice?: number;
  matchCount?: number;
}

interface EndSessionModalProps {
  sessionId: string;
  device: Device;
  onClose: () => void;
  onSuccess: () => void;
}

const categoryLabels: Record<string, string> = {
  DRINK: "مشروبات",
  CHIPS: "شيبسي",
  SNACK: "سناكس",
  EXTRA: "إضافات",
};

export default function EndSessionModal({ sessionId, device, onClose, onSuccess }: EndSessionModalProps) {
  const [session, setSession] = useState<SessionData | null>(null);
  const { data: sessionAuth } = useSession();
  const isAdmin = sessionAuth?.user?.role === "ADMIN";
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [ending, setEnding] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("DRINK");
  const [addingProduct, setAddingProduct] = useState<string | null>(null);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED">("FIXED");
  const [matchCount, setMatchCount] = useState(1);
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "فاتورة",
  });

  const fetchSession = useCallback(async () => {
    const [sessRes, prodRes] = await Promise.all([
      fetch(`/api/sessions/${sessionId}`),
      fetch("/api/products"),
    ]);
    const sessData = await sessRes.json();
    const prodData = await prodRes.json();
    setSession(sessData);
    setProducts(prodData);
    setDiscount(sessData.discount || 0);
    setDiscountType(sessData.discountType || "FIXED");
    if (sessData.matchCount) setMatchCount(sessData.matchCount);
    setLoading(false);
  }, [sessionId]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  async function addOrder(productId: string, quantity: number) {
    setAddingProduct(productId);
    await fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_ORDER", orderItem: { productId, quantity } }),
    });
    await fetchSession();
    setAddingProduct(null);
  }

  async function setDiscountAction() {
    await fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SET_DISCOUNT", discount, discountType }),
    });
    await fetchSession();
  }

  async function endSession() {
    setEnding(true);
    await fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "END", matchCount }),
    });
    // Print receipt
    if (isAdmin && handlePrint) {
      handlePrint();
    }
    onSuccess();
  }

  if (loading || !session) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
        <div className="w-10 h-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  const elapsedMinutes = getElapsedMinutes(session.startTime);
  const liveSessionPrice = session.type === "OPEN"
    ? (elapsedMinutes / 60) * session.pricePerHour
    : session.type === "MATCH"
    ? matchCount * (session.matchPrice || 20)
    : session.sessionPrice;

  const rawTotal = liveSessionPrice + session.orderTotal;
  const discountAmount = discountType === "PERCENTAGE"
    ? rawTotal * (discount / 100)
    : discount;
  const finalTotal = Math.max(0, rawTotal - discountAmount);

  const categorizedProducts: Record<string, Product[]> = {};
  for (const p of products) {
    if (!categorizedProducts[p.category]) categorizedProducts[p.category] = [];
    categorizedProducts[p.category].push(p);
  }

  return (
    <>
      {/* Print receipt - hidden on screen */}
      <div ref={printRef} className="hidden print:block p-4 text-black font-mono text-sm">
        <div className="text-center mb-4">
          <p className="text-xl font-bold">PS Cafe Manager</p>
          <p>نظام إدارة محل البلايستيشن</p>
          <p>══════════════════════</p>
        </div>
        <p>الجهاز: {device.type} #{device.number}</p>
        {session.gameType && <p>اللعبة: {session.gameType}</p>}
        <p>الوقت: {formatTime(session.startTime)} - {formatTime(new Date())}</p>
        <p>المدة: {formatDuration(elapsedMinutes)}</p>
        {session.type === "MATCH" && <p>الماتشات: {matchCount} × {formatCurrency(session.matchPrice || 20)}</p>}
        {session.customerName && <p>العميل: {session.customerName}</p>}
        <p>══════════════════════</p>
        <p>الجلسة: {formatCurrency(liveSessionPrice)}</p>
        {session.orderItems.map((item, i) => (
          <p key={i}>{item.productName} x{item.quantity}: {formatCurrency(item.total)}</p>
        ))}
        {discountAmount > 0 && <p>خصم: -{formatCurrency(discountAmount)}</p>}
        <p>══════════════════════</p>
        <p className="text-lg font-bold">الإجمالي: {formatCurrency(finalTotal)}</p>
        <p className="text-center mt-4">شكراً لزيارتكم 🎮</p>
      </div>

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
        <div
          className="w-full max-w-2xl rounded-3xl p-6 my-4 animate-fade-up no-print"
          style={{ background: "#13131f", border: "1px solid rgba(124,58,237,0.2)", boxShadow: "0 25px 50px rgba(0,0,0,0.5)" }}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)" }}>
                {device.number}
              </div>
              <div>
                <h2 className="text-white font-bold text-lg">إنهاء الجلسة</h2>
                <p className="text-gray-500 text-sm">{device.type} · {formatDuration(elapsedMinutes)}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all">
              <X size={20} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left - Cafe orders */}
            <div>
              <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                <Coffee size={16} className="text-yellow-400" />
                إضافة طلبات الكافيه
              </h3>

              {/* Category tabs */}
              <div className="flex gap-1 mb-3 flex-wrap">
                {Object.keys(categorizedProducts).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${selectedCategory === cat ? "text-white bg-purple-600" : "text-gray-400 bg-white/5 hover:text-white"}`}
                  >
                    {categoryLabels[cat] || cat}
                  </button>
                ))}
              </div>

              {/* Products */}
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(categorizedProducts[selectedCategory] || []).map((product) => (
                  <div key={product._id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/3 border border-white/5">
                    <div>
                      <p className="text-white text-sm font-medium">{product.name}</p>
                      <p className="text-yellow-400 text-xs">{formatCurrency(product.price)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => addOrder(product._id, 1)}
                        disabled={addingProduct === product._id || product.stock === 0}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white disabled:opacity-40 transition-all hover:brightness-110"
                        style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)" }}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Current order items */}
              {session.orderItems.length > 0 && (
               <div className="mt-4">
                  <p className="text-gray-400 text-xs mb-2">الطلبات الحالية:</p>
                  {session.orderItems.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm py-1 border-b border-white/5">
                      <span className="text-gray-300">{item.productName} × {item.quantity}</span>
                      <span className="text-yellow-400">{formatCurrency(item.total)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right - Bill summary */}
            <div>
              <h3 className="text-white font-medium mb-3">ملخص الفاتورة</h3>

              <div className="p-4 rounded-2xl bg-white/3 border border-white/5 space-y-3">
                {session.type === "MATCH" && (
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-gray-400 text-sm">عدد المباريات:</span>
                    <input
                      type="number"
                      min={1}
                      value={matchCount}
                      onChange={(e) => setMatchCount(Number(e.target.value) || 1)}
                      className="bg-white/5 border border-white/10 rounded-xl py-1.5 px-3 text-white text-sm focus:outline-none focus:border-purple-500 w-20 text-center"
                    />
                    <span className="text-gray-500 text-xs text-right w-full">× {formatCurrency(session.matchPrice || 20)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">الجلسة ({session.type === "HOURLY" ? "ساعة" : session.type === "HALF_HOUR" ? "نصف ساعة" : session.type === "MATCH" ? "ماتش" : "مفتوح"})</span>
                  <span className="text-white">{formatCurrency(liveSessionPrice)}</span>
                </div>
                {session.orderTotal > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">الكافيه</span>
                    <span className="text-yellow-400">{formatCurrency(session.orderTotal)}</span>
                  </div>
                )}
                <div className="border-t border-white/5 pt-2">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-400">الإجمالي قبل الخصم</span>
                    <span className="text-white">{formatCurrency(rawTotal)}</span>
                  </div>
                </div>

                {/* Discount */}
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(Number(e.target.value))}
                    min={0}
                    placeholder="خصم"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as "PERCENTAGE" | "FIXED")}
                    className="bg-white/5 border border-white/10 rounded-xl py-2 px-2 text-gray-300 text-sm focus:outline-none focus:border-purple-500"
                  >
                    <option className="bg-gray-900 text-white" value="FIXED">ج.م</option>
                    <option className="bg-gray-900 text-white" value="PERCENTAGE">%</option>
                  </select>
                  <button
                    onClick={setDiscountAction}
                    className="px-3 rounded-xl text-xs text-purple-400 bg-purple-600/20 border border-purple-600/30 hover:bg-purple-600/30"
                  >
                    تطبيق
                  </button>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-red-400">
                    <span>خصم</span>
                    <span>- {formatCurrency(discountAmount)}</span>
                  </div>
                )}

                <div className="border-t border-white/10 pt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300 font-medium">الإجمالي النهائي</span>
                    <span className="text-green-400 font-bold text-2xl">{formatCurrency(finalTotal)}</span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="mt-4 space-y-2">
                <button
                  onClick={endSession}
                  disabled={ending}
                  className="w-full py-3 rounded-xl text-white font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)", boxShadow: "0 0 20px rgba(239,68,68,0.3)" }}
                >
                  {ending ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Square size={16} />
                      {isAdmin ? "إنهاء الجلسة وطباعة الفاتورة" : "إنهاء الجلسة"}
                    </>
                  )}
                </button>
                {isAdmin && (
                  <button
                    onClick={() => handlePrint && handlePrint()}
                    className="w-full py-2.5 rounded-xl text-gray-300 bg-white/5 hover:bg-white/8 transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <Printer size={15} />
                    طباعة مؤقتة
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
