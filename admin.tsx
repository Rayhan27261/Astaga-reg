import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Lock, LogOut, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { CATEGORIES, formatIDR, setProducts, type Product } from "@/data";
import { useProducts } from "@/hooks/use-products";
import {
  addProductApi,
  deleteProductApi,
  isAdminLoggedIn,
  loginAdmin,
  logoutAdmin,
  verifyAdminSession,
} from "@/lib/api";
import type { useStore } from "@/hooks/use-store";

// Halaman ini sengaja tidak ditautkan mencolok di navigasi utama.
// Admin membukanya lewat URL langsung: /admin
export function AdminLogin({ store }: { store: ReturnType<typeof useStore> }) {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAdminLoggedIn()) setLocation("/admin");
  }, [setLocation]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await loginAdmin(password);
      store.notify("Berhasil masuk sebagai admin");
      setLocation("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal login. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto grid min-h-[70dvh] max-w-md place-items-center px-5 py-16">
      <div className="w-full rounded-[24px] border border-border bg-card p-7 sm:p-9">
        <div className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
          <Lock size={22} />
        </div>
        <h1 className="mt-6 font-display text-3xl font-extrabold">Admin Veloura</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Halaman ini khusus untuk pemilik toko. Masukkan password admin untuk mengelola produk.
        </p>
        <form onSubmit={submit} className="mt-7 grid gap-4">
          <label className="grid gap-2 text-xs font-bold">
            Password admin
            <input
              data-testid="input-admin-password"
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 rounded-xl border border-input bg-background px-4 text-sm font-normal outline-none focus:border-primary"
              placeholder="••••••••"
            />
          </label>
          {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
          <button
            data-testid="button-admin-login"
            disabled={loading || !password}
            className="h-12 rounded-full bg-primary font-bold text-primary-foreground transition hover:-translate-y-0.5 disabled:opacity-50"
          >
            {loading ? "Memeriksa..." : "Masuk"}
          </button>
        </form>
      </div>
    </main>
  );
}

const emptyForm = {
  name: "",
  category: CATEGORIES[1] ?? "",
  price: "",
  oldPrice: "",
  image: "",
  description: "",
  stock: "",
  variants: "",
  isNew: false,
  featured: false,
};

export function AdminDashboard({ store }: { store: ReturnType<typeof useStore> }) {
  const [, setLocation] = useLocation();
  const products = useProducts();
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    verifyAdminSession().then((ok) => {
      if (!ok) setLocation("/admin/login");
      setChecking(false);
    });
  }, [setLocation]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const price = Number(form.price);
    if (!form.name.trim()) return setError("Nama produk wajib diisi.");
    if (!form.category) return setError("Pilih kategori.");
    if (!Number.isFinite(price) || price <= 0) return setError("Harga tidak valid.");
    if (!form.image.trim()) return setError("URL gambar wajib diisi.");

    setSaving(true);
    try {
      const created: Product = await addProductApi({
        name: form.name.trim(),
        category: form.category,
        price,
        oldPrice: form.oldPrice ? Number(form.oldPrice) : undefined,
        image: form.image.trim(),
        description: form.description.trim() || undefined,
        stock: form.stock ? Number(form.stock) : undefined,
        variants: form.variants.trim() || undefined,
        isNew: form.isNew,
        featured: form.featured,
      });
      setProducts([created, ...products]);
      store.notify(`Produk "${created.name}" berhasil ditambahkan`);
      setForm(emptyForm);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan produk.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (product: Product) => {
    if (!window.confirm(`Hapus "${product.name}" dari toko?`)) return;
    setDeletingId(product.id);
    try {
      await deleteProductApi(product.id);
      setProducts(products.filter((p) => p.id !== product.id));
      store.notify(`Produk "${product.name}" dihapus`);
    } catch (err) {
      store.notify(err instanceof Error ? err.message : "Gagal menghapus produk");
    } finally {
      setDeletingId(null);
    }
  };

  const doLogout = () => {
    logoutAdmin();
    store.notify("Kamu sudah keluar dari admin");
    setLocation("/");
  };

  if (checking) {
    return <main className="grid min-h-[60dvh] place-items-center px-5 text-sm text-muted-foreground">Memeriksa sesi admin...</main>;
  }

  return (
    <main className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-3.5 py-1.5 text-xs font-bold text-primary">
            <ShieldCheck size={14} /> Admin Veloura
          </div>
          <h1 className="mt-3 font-display text-4xl font-extrabold">Kelola produk.</h1>
          <p className="mt-2 text-sm text-muted-foreground">Produk yang kamu tambahkan langsung tersimpan di server dan terlihat semua pengunjung.</p>
        </div>
        <button
          data-testid="button-admin-logout"
          onClick={doLogout}
          className="flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-bold transition hover:border-destructive hover:text-destructive"
        >
          <LogOut size={16} /> Keluar
        </button>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <form onSubmit={submit} className="h-fit rounded-[24px] border border-border bg-card p-5 sm:p-7">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
            <Plus size={20} className="text-primary" /> Tambah produk baru
          </h2>
          <div className="mt-6 grid gap-4">
            <label className="grid gap-2 text-xs font-bold">
              Nama produk
              <input data-testid="input-product-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:border-primary" placeholder="cth. Nova Desk Lamp" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-xs font-bold">
                Kategori
                <select data-testid="select-product-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:border-primary">
                  {CATEGORIES.filter((c) => c !== "Semua").map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="grid gap-2 text-xs font-bold">
                Stok
                <input data-testid="input-product-stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} type="number" min={0} className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:border-primary" placeholder="10" />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-xs font-bold">
                Harga (Rp)
                <input data-testid="input-product-price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} type="number" min={0} className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:border-primary" placeholder="299000" />
              </label>
              <label className="grid gap-2 text-xs font-bold">
                Harga coret (opsional)
                <input data-testid="input-product-old-price" value={form.oldPrice} onChange={(e) => setForm({ ...form, oldPrice: e.target.value })} type="number" min={0} className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:border-primary" placeholder="349000" />
              </label>
            </div>
            <label className="grid gap-2 text-xs font-bold">
              URL gambar
              <input data-testid="input-product-image" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:border-primary" placeholder="https://..." />
            </label>
            <label className="grid gap-2 text-xs font-bold">
              Deskripsi (opsional)
              <textarea data-testid="input-product-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="min-h-20 rounded-xl border border-input bg-background p-3 text-sm font-normal outline-none focus:border-primary" placeholder="Ceritakan produknya sedikit..." />
            </label>
            <label className="grid gap-2 text-xs font-bold">
              Varian (opsional, pisahkan koma)
              <input data-testid="input-product-variants" value={form.variants} onChange={(e) => setForm({ ...form, variants: e.target.value })} className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:border-primary" placeholder="cth. Hitam, Putih" />
            </label>
            <div className="flex flex-wrap gap-5">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input data-testid="checkbox-product-new" type="checkbox" checked={form.isNew} onChange={(e) => setForm({ ...form, isNew: e.target.checked })} className="size-4 accent-primary" /> Tandai NEW
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input data-testid="checkbox-product-featured" type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="size-4 accent-primary" /> Tampilkan di halaman utama
              </label>
            </div>
            {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
            <button data-testid="button-save-product" disabled={saving} className="h-12 rounded-full bg-primary font-bold text-primary-foreground transition hover:-translate-y-0.5 disabled:opacity-50">
              {saving ? "Menyimpan..." : "Tambahkan produk"}
            </button>
          </div>
        </form>

        <div>
          <h2 className="font-display text-2xl font-bold">Produk saat ini ({products.length})</h2>
          <div className="mt-5 grid max-h-[720px] gap-3 overflow-y-auto pr-1">
            {products.map((product) => (
              <div key={product.id} data-testid={`admin-row-${product.id}`} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-3">
                <img src={product.image} alt={product.name} className="size-16 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{product.name}</p>
                  <p className="text-xs text-muted-foreground">{product.category} · {formatIDR(product.price)}</p>
                </div>
                <button
                  data-testid={`button-delete-product-${product.id}`}
                  onClick={() => remove(product)}
                  disabled={deletingId === product.id}
                  className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
