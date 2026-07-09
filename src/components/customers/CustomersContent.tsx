"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Users, Search, Star, Phone, Calendar } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Customer {
  _id: string;
  name: string;
  phone: string;
  points: number;
  totalVisits: number;
  totalSpent: number;
  createdAt: string;
}

export default function CustomersContent() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "" });
  const [loading, setLoading] = useState(false);

  const fetchCustomers = useCallback(async (q = "") => {
    const res = await fetch(`/api/customers${q ? `?q=${q}` : ""}`);
    const data = await res.json();
    setCustomers(data);
  }, []);

  useEffect(() => {
    fetchCustomers(search);
  }, [fetchCustomers, search]);

  async function addCustomer(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setShowAdd(false);
    setForm({ name: "", phone: "" });
    setLoading(false);
    fetchCustomers();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-96">
          <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو رقم الهاتف..."
            className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pr-10 pl-4 text-white focus:outline-none focus:border-purple-500 transition-all"
          />
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white font-medium w-full sm:w-auto"
          style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)" }}
        >
          <Plus size={18} />
          إضافة عميل
        </button>
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="glass-strong rounded-2xl p-5 animate-fade-up">
          <form onSubmit={addCustomer} className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <label className="text-gray-400 text-xs mb-1 block">اسم العميل</label>
              <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500" />
            </div>
            <div className="flex-1 w-full">
              <label className="text-gray-400 text-xs mb-1 block">رقم الهاتف</label>
              <input required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500" />
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button type="submit" disabled={loading} className="px-6 py-2.5 rounded-xl text-white font-medium flex-1 sm:flex-none" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                حفظ
              </button>
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2.5 rounded-xl text-gray-400 bg-white/5">
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Customers Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 text-gray-400">
                <th className="text-right py-3 px-4 font-medium">العميل</th>
                <th className="text-right py-3 px-4 font-medium">النقاط</th>
                <th className="text-right py-3 px-4 font-medium">الزيارات</th>
                <th className="text-right py-3 px-4 font-medium">إجمالي المدفوعات</th>
                <th className="text-right py-3 px-4 font-medium">تاريخ التسجيل</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c._id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
                        {c.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-white font-medium">{c.name}</p>
                        <p className="text-gray-500 text-xs flex items-center gap-1 mt-0.5">
                          <Phone size={10} /> {c.phone}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 text-yellow-400 bg-yellow-400/10 px-2 py-1 rounded-lg w-fit">
                      <Star size={14} className="fill-yellow-400" />
                      <span className="font-bold">{c.points}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-300">{c.totalVisits} زيارة</td>
                  <td className="py-3 px-4 text-green-400 font-medium">{formatCurrency(c.totalSpent)}</td>
                  <td className="py-3 px-4 text-gray-500 text-xs flex items-center gap-1">
                    <Calendar size={12} />
                    {formatDate(c.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {customers.length === 0 && (
          <div className="text-center py-12">
            <Users size={48} className="mx-auto mb-3 text-gray-700" />
            <p className="text-gray-500">لا يوجد عملاء مطابقين للبحث</p>
          </div>
        )}
      </div>
    </div>
  );
}
