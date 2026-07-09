"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Coffee, AlertTriangle, Package, Edit2, Check, X, Receipt, Printer, Trash } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useSession } from "next-auth/react";
import { useReactToPrint } from "react-to-print";

interface Category {
  _id: string;
  name: string;
  color: string;
}

interface Product {
  _id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  lowStockAlert: number;
  isAvailable: boolean;
}

export default function CafeContent() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<"ALL" | string>("ALL");
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  const [editingStock, setEditingStock] = useState<{ id: string; val: number } | null>(null);
  
  const [productForm, setProductForm] = useState({ name: "", category: "", price: "", stock: "", lowStockAlert: "5" });
  const [categoryForm, setCategoryForm] = useState({ name: "", color: "#3b82f6" });
  
  const [loading, setLoading] = useState(false);
  const [invoiceItems, setInvoiceItems] = useState<{ product: Product, quantity: number }[]>([]);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceDiscount, setInvoiceDiscount] = useState(0);
  const [invoiceDiscountType, setInvoiceDiscountType] = useState<"PERCENTAGE" | "FIXED">("FIXED");

  const printRef = useRef<HTMLDivElement>(null);
  const [lastInvoice, setLastInvoice] = useState<any>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "فاتورة كافيه",
  });

  const fetchProducts = useCallback(async () => {
    const res = await fetch("/api/products");
    const data = await res.json();
    setProducts(data);
  }, []);

  const fetchCategories = useCallback(async () => {
    const res = await fetch("/api/categories");
    const data = await res.json();
    setCategories(data);
    if (data.length > 0 && !productForm.category) {
      setProductForm(prev => ({ ...prev, category: data[0].name }));
    }
  }, [productForm.category]);

  useEffect(() => { 
    fetchProducts(); 
    fetchCategories();
  }, [fetchProducts, fetchCategories]);

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...productForm, price: Number(productForm.price), stock: Number(productForm.stock), lowStockAlert: Number(productForm.lowStockAlert) }),
    });
    setShowAddProduct(false);
    setLoading(false);
    fetchProducts();
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(categoryForm),
    });
    setShowAddCategory(false);
    setLoading(false);
    fetchCategories();
  }

  async function updateStock(id: string, stock: number) {
    await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock }),
    });
    setEditingStock(null);
    fetchProducts();
  }

  async function deleteCategory(id: string) {
    if (!confirm("هل أنت متأكد من حذف هذه الفئة؟")) return;
    await fetch(`/api/categories/${id}`, { method: "DELETE" });
    fetchCategories();
  }

  // Invoice functions
  const addToInvoice = (product: Product) => {
    setInvoiceItems(prev => {
      const existing = prev.find(i => i.product._id === product._id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map(i => i.product._id === product._id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      if (product.stock > 0) {
        return [...prev, { product, quantity: 1 }];
      }
      return prev;
    });
  };

  const removeFromInvoice = (productId: string) => {
    setInvoiceItems(prev => prev.filter(i => i.product._id !== productId));
  };

  const submitInvoice = async () => {
    if (invoiceItems.length === 0) return;
    setInvoiceLoading(true);
    
    const orderItems = invoiceItems.map(i => ({
      productId: i.product._id,
      quantity: i.quantity
    }));

    const res = await fetch("/api/sessions/cafe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderItems,
        discount: invoiceDiscount,
        discountType: invoiceDiscountType
      })
    });

    const data = await res.json();
    if (res.ok) {
      setLastInvoice(data);
      // Let React state update before printing
      setTimeout(() => {
        if (isAdmin && handlePrint) handlePrint();
        setInvoiceItems([]);
        setInvoiceDiscount(0);
        setShowInvoiceModal(false);
        fetchProducts(); // Refresh stock
      }, 500);
    } else {
      alert(data.error);
    }
    setInvoiceLoading(false);
  };

  const filteredProducts = selectedCat === "ALL" ? products : products.filter(p => p.category === selectedCat);
  const lowStockProducts = products.filter(p => p.stock <= p.lowStockAlert && p.stock > 0);
  const outOfStock = products.filter(p => p.stock === 0);

  const getCategoryColor = (catName: string) => {
    const cat = categories.find(c => c.name === catName);
    return cat ? cat.color : "#3b82f6";
  };

  const invoiceRawTotal = invoiceItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const invoiceDiscountAmount = invoiceDiscountType === "PERCENTAGE" 
    ? invoiceRawTotal * (invoiceDiscount / 100) 
    : invoiceDiscount;
  const invoiceFinalTotal = Math.max(0, invoiceRawTotal - invoiceDiscountAmount);

  return (
    <div className="space-y-6">
      {/* Alerts */}
      {(lowStockProducts.length > 0 || outOfStock.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {outOfStock.length > 0 && (
            <div className="p-4 rounded-2xl border border-red-500/30 bg-red-500/5 flex items-center gap-3">
              <AlertTriangle size={20} className="text-red-400 flex-shrink-0" />
              <div>
                <p className="text-red-400 font-medium text-sm">منتجات نفدت من المخزون</p>
                <p className="text-gray-400 text-xs">{outOfStock.map(p => p.name).join("، ")}</p>
              </div>
            </div>
          )}
          {lowStockProducts.length > 0 && (
            <div className="p-4 rounded-2xl border border-yellow-500/30 bg-yellow-500/5 flex items-center gap-3">
              <Package size={20} className="text-yellow-400 flex-shrink-0" />
              <div>
                <p className="text-yellow-400 font-medium text-sm">مخزون منخفض</p>
                <p className="text-gray-400 text-xs">{lowStockProducts.map(p => `${p.name} (${p.stock})`).join("، ")}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2 items-center">
          <button
            onClick={() => setSelectedCat("ALL")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${selectedCat === "ALL" ? "text-white bg-purple-600" : "text-gray-400 glass hover:text-white"}`}
          >
            الكل ({products.length})
          </button>
          {categories.map((cat) => {
            const count = products.filter(p => p.category === cat.name).length;
            return (
              <div key={cat._id} className="relative group flex items-center">
                <button
                  onClick={() => setSelectedCat(cat.name)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${selectedCat === cat.name ? "text-white" : "text-gray-400 glass hover:text-white"}`}
                  style={selectedCat === cat.name ? { background: cat.color } : {}}
                >
                  {cat.name} ({count})
                </button>
                {isAdmin && (
                  <button 
                    onClick={() => deleteCategory(cat._id)}
                    className="absolute -top-2 -right-2 hidden group-hover:flex w-5 h-5 bg-red-500 text-white rounded-full items-center justify-center text-xs shadow-md"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            );
          })}
          {isAdmin && (
            <button
              onClick={() => setShowAddCategory(!showAddCategory)}
              className="px-3 py-2 rounded-xl text-sm font-medium text-purple-400 border border-purple-500/30 hover:bg-purple-500/10 transition-all flex items-center gap-1"
            >
              <Plus size={14} /> فئة جديدة
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowInvoiceModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-medium transition-all"
            style={{ background: "linear-gradient(135deg, #10b981, #059669)", boxShadow: "0 0 15px rgba(16,185,129,0.3)" }}
          >
            <Receipt size={18} />
            فاتورة بيع مباشر
          </button>
          {isAdmin && (
            <button
              onClick={() => setShowAddProduct(!showAddProduct)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-medium transition-all"
              style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)", boxShadow: "0 0 15px rgba(124,58,237,0.3)" }}
            >
              <Plus size={18} />
              إضافة منتج
            </button>
          )}
        </div>
      </div>

      {/* Add Category Form */}
      {showAddCategory && isAdmin && (
        <div className="glass-strong rounded-2xl p-5 animate-fade-up">
          <form onSubmit={addCategory} className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="text-gray-400 text-xs mb-1 block">اسم الفئة</label>
              <input value={categoryForm.name} onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })} required placeholder="عصائر" className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-purple-500" />
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">اللون المميز</label>
              <input type="color" value={categoryForm.color} onChange={e => setCategoryForm({ ...categoryForm, color: e.target.value })} className="h-10 w-20 rounded-xl cursor-pointer bg-transparent border-0" />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={loading} className="px-5 py-2 rounded-xl text-white font-medium bg-purple-600">
                {loading ? "..." : "حفظ"}
              </button>
              <button type="button" onClick={() => setShowAddCategory(false)} className="px-5 py-2 rounded-xl text-gray-400 bg-white/5">إلغاء</button>
            </div>
          </form>
        </div>
      )}

      {/* Add Product form */}
      {showAddProduct && isAdmin && (
        <div className="glass-strong rounded-2xl p-5 animate-fade-up">
          <form onSubmit={addProduct} className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="md:col-span-2">
              <label className="text-gray-400 text-xs mb-1 block">اسم المنتج</label>
              <input value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} required placeholder="كوكاكولا" className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500" />
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">الفئة</label>
              <select value={productForm.category} onChange={e => setProductForm({ ...productForm, category: e.target.value })} required className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500">
                {categories.map(c => <option className="bg-gray-900 text-white" key={c._id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">السعر (ج.م)</label>
              <input type="number" value={productForm.price} onChange={e => setProductForm({ ...productForm, price: e.target.value })} required min={0} className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500" />
            </div>
            <div>
              <label className="text-gray-400 text-xs mb-1 block">المخزون</label>
              <input type="number" value={productForm.stock} onChange={e => setProductForm({ ...productForm, stock: e.target.value })} required min={0} className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-purple-500" />
            </div>
            <div className="md:col-span-5 flex gap-3">
              <button type="submit" disabled={loading} className="px-6 py-2.5 rounded-xl text-white font-medium" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                {loading ? "جاري الإضافة..." : "إضافة"}
              </button>
              <button type="button" onClick={() => setShowAddProduct(false)} className="px-6 py-2.5 rounded-xl text-gray-400 bg-white/5">إلغاء</button>
            </div>
          </form>
        </div>
      )}

      {/* Products grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredProducts.map(product => {
          const color = getCategoryColor(product.category);
          const isLowStock = product.stock <= product.lowStockAlert && product.stock > 0;
          const isOutOfStock = product.stock === 0;

          return (
            <div
              key={product._id}
              className="rounded-2xl p-4 transition-all group"
              style={{ background: `${color}10`, border: `1px solid ${color}30` }}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-white font-medium">{product.name}</p>
                  <span className="text-xs px-2 py-0.5 rounded-lg mt-1 inline-block" style={{ background: `${color}20`, color: color }}>
                    {product.category}
                  </span>
                </div>
                <p className="text-green-400 font-bold text-lg">{formatCurrency(product.price)}</p>
              </div>

              {/* Stock */}
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-2">
                  <Package size={14} className={isOutOfStock ? "text-red-400" : isLowStock ? "text-yellow-400" : "text-gray-500"} />
                  {editingStock?.id === product._id ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={editingStock.val}
                        onChange={e => setEditingStock({ id: product._id, val: Number(e.target.value) })}
                        className="w-16 bg-white/10 border border-white/20 rounded-lg px-2 py-0.5 text-white text-sm focus:outline-none"
                        min={0}
                        autoFocus
                      />
                      <button onClick={() => updateStock(product._id, editingStock.val)} className="text-green-400 hover:text-green-300"><Check size={14} /></button>
                      <button onClick={() => setEditingStock(null)} className="text-gray-500 hover:text-gray-300"><X size={14} /></button>
                    </div>
                  ) : (
                    <span className={`text-sm ${isOutOfStock ? "text-red-400" : isLowStock ? "text-yellow-400" : "text-gray-400"}`}>
                      {isOutOfStock ? "نفد" : `${product.stock} قطعة`}
                    </span>
                  )}
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditingStock({ id: product._id, val: product.stock })}
                      className="p-1.5 rounded-lg text-gray-500 hover:text-purple-400 hover:bg-purple-400/10 transition-all opacity-0 group-hover:opacity-100"
                      title="تعديل المخزون"
                    >
                      <Edit2 size={12} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <Coffee size={48} className="mx-auto mb-3 text-gray-700" />
          <p className="text-gray-500">لا توجد منتجات في هذه الفئة</p>
        </div>
      )}

      {/* Invoice Modal */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-4xl rounded-3xl p-6 my-4 animate-fade-up" style={{ background: "#13131f", border: "1px solid rgba(16,185,129,0.2)", boxShadow: "0 25px 50px rgba(0,0,0,0.5)" }}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Receipt className="text-green-400" />
                فاتورة بيع مباشر (كافيه)
              </h2>
              <button onClick={() => setShowInvoiceModal(false)} className="text-gray-400 hover:text-white"><X /></button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Products selector */}
              <div>
                <h3 className="text-gray-300 font-medium mb-3">اختر المنتجات</h3>
                
                {/* Category tabs */}
                <div className="flex gap-1 mb-3 flex-wrap">
                  {categories.map((cat) => (
                    <button
                      key={cat._id}
                      onClick={() => setSelectedCat(cat.name)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${selectedCat === cat.name ? "text-white" : "text-gray-400 bg-white/5 hover:text-white"}`}
                      style={selectedCat === cat.name ? { background: cat.color } : {}}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                  {filteredProducts.map(product => (
                    <div key={product._id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors cursor-pointer" onClick={() => addToInvoice(product)}>
                      <div>
                        <p className="text-white text-sm font-medium">{product.name}</p>
                        <p className="text-green-400 text-xs">{formatCurrency(product.price)}</p>
                      </div>
                      <div className="text-gray-400 text-xs flex items-center gap-1">
                        <Package size={12}/> {product.stock}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Invoice Summary */}
              <div>
                <h3 className="text-gray-300 font-medium mb-3">تفاصيل الفاتورة</h3>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 min-h-[300px] flex flex-col">
                  <div className="flex-1 space-y-2">
                    {invoiceItems.length === 0 ? (
                      <p className="text-gray-500 text-center text-sm mt-10">لم يتم إضافة منتجات للفاتورة</p>
                    ) : (
                      invoiceItems.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center text-sm border-b border-white/5 pb-2">
                          <div>
                            <span className="text-white">{item.product.name}</span>
                            <span className="text-gray-400 text-xs mx-2">x{item.quantity}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-green-400">{formatCurrency(item.product.price * item.quantity)}</span>
                            <button onClick={() => removeFromInvoice(item.product._id)} className="text-red-400 hover:text-red-300"><Trash size={14}/></button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">الإجمالي قبل الخصم</span>
                      <span className="text-white">{formatCurrency(invoiceRawTotal)}</span>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={invoiceDiscount}
                        onChange={(e) => setInvoiceDiscount(Number(e.target.value))}
                        min={0}
                        placeholder="خصم"
                        className="flex-1 bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white text-sm focus:outline-none focus:border-green-500"
                      />
                      <select
                        value={invoiceDiscountType}
                        onChange={(e) => setInvoiceDiscountType(e.target.value as "PERCENTAGE" | "FIXED")}
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-2 text-gray-300 text-sm focus:outline-none focus:border-green-500"
                      >
                        <option className="bg-gray-900 text-white" value="FIXED">ج.م</option>
                        <option className="bg-gray-900 text-white" value="PERCENTAGE">%</option>
                      </select>
                    </div>

                    {invoiceDiscountAmount > 0 && (
                      <div className="flex justify-between text-sm text-red-400">
                        <span>خصم</span>
                        <span>- {formatCurrency(invoiceDiscountAmount)}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-2">
                      <span className="text-gray-300 font-bold">الإجمالي النهائي</span>
                      <span className="text-green-400 font-bold text-2xl">{formatCurrency(invoiceFinalTotal)}</span>
                    </div>
                  </div>

                  <button
                    onClick={submitInvoice}
                    disabled={invoiceItems.length === 0 || invoiceLoading}
                    className="w-full mt-4 py-3 rounded-xl text-white font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 shadow-lg shadow-green-600/20"
                  >
                    {invoiceLoading ? "جاري المعالجة..." : <>{isAdmin && <Printer size={18} />} {isAdmin ? "حفظ وطباعة الفاتورة" : "حفظ الفاتورة"}</>}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden print receipt for direct sale */}
      {lastInvoice && (
        <div ref={printRef} className="hidden print:block p-4 text-black font-mono text-sm">
          <div className="text-center mb-4">
            <p className="text-xl font-bold">PS Cafe Manager</p>
            <p>فاتورة بيع مباشر</p>
            <p>══════════════════════</p>
          </div>
          <p>رقم الفاتورة: {lastInvoice._id.slice(-6).toUpperCase()}</p>
          <p>الوقت: {new Date(lastInvoice.createdAt).toLocaleString("ar-EG")}</p>
          <p>══════════════════════</p>
          {lastInvoice.orderItems.map((item: any, i: number) => (
            <p key={i}>{item.productName} x{item.quantity}: {formatCurrency(item.total)}</p>
          ))}
          {lastInvoice.discount > 0 && (
            <p>خصم: -{formatCurrency(invoiceDiscountAmount)}</p>
          )}
          <p>══════════════════════</p>
          <p className="text-lg font-bold">الإجمالي: {formatCurrency(lastInvoice.totalAmount)}</p>
          <p className="text-center mt-4">شكراً لزيارتكم ☕</p>
        </div>
      )}
    </div>
  );
}
