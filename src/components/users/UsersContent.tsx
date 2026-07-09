"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, UserCog, Shield, Trash2, Mail } from "lucide-react";
import { useSession } from "next-auth/react";

interface User {
  _id: string;
  name: string;
  email: string;
  role: "ADMIN" | "CASHIER" | "EMPLOYEE";
  isActive: boolean;
}

const roleLabels = {
  ADMIN: { label: "مدير النظام", color: "#ef4444", bg: "rgba(239,68,68,0.1)" },
  CASHIER: { label: "كاشير", color: "#10b981", bg: "rgba(16,185,129,0.1)" },
  EMPLOYEE: { label: "موظف", color: "#3b82f6", bg: "rgba(59,130,246,0.1)" },
};

export default function UsersContent() {
  const { data: session } = useSession();
  const [users, setUsers] = useState<User[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "CASHIER" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  async function addUser(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const err = await res.json();
      setError(err.error || "فشل في الإضافة");
    } else {
      setShowAdd(false);
      setForm({ name: "", email: "", password: "", role: "CASHIER" });
      fetchUsers();
    }
    setLoading(false);
  }

  async function toggleStatus(id: string, isActive: boolean) {
    await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    fetchUsers();
  }

  async function deleteUser(id: string) {
    if (!confirm("هل أنت متأكد من حذف هذا المستخدم؟")) return;
    await fetch(`/api/users/${id}`, { method: "DELETE" });
    fetchUsers();
  }

  // Only admins can see this page content, though API protects it anyway.
  if (session?.user?.role !== "ADMIN") {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <Shield size={48} className="text-red-500 mb-4 opacity-50" />
        <h2 className="text-white text-xl font-bold mb-2">غير مصرح لك بالدخول</h2>
        <p className="text-gray-400">هذه الصفحة متاحة لمدير النظام فقط</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-white font-bold text-lg">{users.length} مستخدم</h3>
          <p className="text-gray-500 text-sm">إدارة الصلاحيات وحسابات الدخول</p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-medium transition-all"
          style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)" }}
        >
          <Plus size={18} />
          إضافة مستخدم
        </button>
      </div>

      {showAdd && (
        <div className="glass-strong rounded-2xl p-5 animate-fade-up border border-purple-500/30">
          <form onSubmit={addUser} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-gray-400 text-xs mb-1 block">الاسم</label>
              <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:border-purple-500" />
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">البريد الإلكتروني</label>
              <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:border-purple-500" />
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">كلمة المرور</label>
              <input type="password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} minLength={6} className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:border-purple-500" />
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">الصلاحية</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:border-purple-500">
                <option className="bg-gray-900 text-white" value="ADMIN">مدير</option>
                <option className="bg-gray-900 text-white" value="CASHIER">كاشير</option>
                <option className="bg-gray-900 text-white" value="EMPLOYEE">موظف</option>
              </select>
            </div>
            {error && <p className="text-red-400 text-sm md:col-span-2 lg:col-span-4 bg-red-500/10 p-2 rounded-lg">{error}</p>}
            <div className="md:col-span-2 lg:col-span-4 flex gap-3 mt-2">
              <button type="submit" disabled={loading} className="px-6 py-2 rounded-xl text-white font-medium bg-green-600 hover:bg-green-500 transition-all">
                {loading ? "جاري الحفظ..." : "حفظ المستخدم"}
              </button>
              <button type="button" onClick={() => setShowAdd(false)} className="px-6 py-2 rounded-xl text-gray-400 bg-white/5 hover:bg-white/10 transition-all">
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {users.map(user => {
          const roleConfig = roleLabels[user.role];
          return (
            <div key={user._id} className={`p-5 rounded-2xl border transition-all ${user.isActive ? 'glass border-white/10' : 'bg-gray-900/50 border-red-500/20'}`}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl" style={{ background: roleConfig.bg, color: roleConfig.color }}>
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-white font-bold">{user.name}</h4>
                    <span className="text-xs px-2 py-0.5 rounded-lg mt-1 inline-block" style={{ background: roleConfig.bg, color: roleConfig.color }}>
                      {roleConfig.label}
                    </span>
                  </div>
                </div>
                {user._id !== session?.user?.id && (
                  <button onClick={() => deleteUser(user._id)} className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-400/10 transition-all">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              
              <div className="space-y-3 mt-4 text-sm text-gray-400">
                <div className="flex items-center gap-2">
                  <Mail size={16} />
                  <span>{user.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield size={16} />
                  <span>الصلاحيات: {roleConfig.label}</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between">
                <span className={`text-xs font-medium ${user.isActive ? 'text-green-400' : 'text-red-400'}`}>
                  {user.isActive ? 'حساب نشط' : 'حساب موقوف'}
                </span>
                {user._id !== session?.user?.id && (
                  <button
                    onClick={() => toggleStatus(user._id, user.isActive)}
                    className={`text-xs px-3 py-1.5 rounded-lg transition-all ${user.isActive ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'}`}
                  >
                    {user.isActive ? 'إيقاف الحساب' : 'تفعيل الحساب'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
