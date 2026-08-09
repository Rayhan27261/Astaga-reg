export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  discount?: number;
  rating: number;
  reviews: number;
  stock: number;
  image: string;
  gallery: string[];
  description: string;
  specs: string[];
  variants?: string[];
  featured?: boolean;
  isNew?: boolean;
};

export type CartItem = { productId: string; quantity: number; variant?: string };
export type User = { name: string; email: string };
export type Order = { orderNumber: string; items: CartItem[]; customer: User & { address: string; city: string; phone: string; note?: string }; payment: string; subtotal: number; discount: number; shipping: number; total: number; createdAt: string };

export const WHATSAPP_ADMIN = "6281234567890";
export const CATEGORIES = ["Semua", "Elektronik", "Fashion", "Gaming", "Aksesori", "Digital", "Home"];

const p = (id: string, name: string, category: string, price: number, image: string, extra: Partial<Product> = {}): Product => ({
  id, name, category, price, rating: 4.7, reviews: 86, stock: 12, image, gallery: [image], description: "Detail kecil yang membuat rutinitas sehari-hari terasa lebih baik. Dipilih Veloura untuk kualitas, fungsi, dan karakter yang terasa.", specs: ["Material premium", "Garansi toko 12 bulan", "Siap dikirim hari ini"], ...extra
});

const seedProducts: Product[] = [
  p("airwave-mini", "Airwave Mini Speaker", "Elektronik", 389000, "https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?auto=compress&cs=tinysrgb&w=900", { oldPrice: 459000, discount: 15, featured: true, isNew: true, rating: 4.8, reviews: 124, variants: ["Lilac", "Midnight"] }),
  p("moss-keyboard", "Moss Mechanical Keyboard", "Gaming", 849000, "https://images.pexels.com/photos/2115257/pexels-photo-2115257.jpeg?auto=compress&cs=tinysrgb&w=900", { oldPrice: 999000, discount: 15, featured: true, rating: 4.9, reviews: 72, variants: ["Sage", "Cream"] }),
  p("arc-lamp", "Arc Ambient Lamp", "Home", 519000, "https://images.pexels.com/photos/1112598/pexels-photo-1112598.jpeg?auto=compress&cs=tinysrgb&w=900", { featured: true, rating: 4.6, reviews: 51 }),
  p("studio-headphones", "Studio Loop Headphones", "Elektronik", 699000, "https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?auto=compress&cs=tinysrgb&w=900", { oldPrice: 799000, discount: 12, rating: 4.7, reviews: 93, variants: ["Cloud", "Onyx"] }),
  p("daily-tote", "Daily Form Tote", "Fashion", 279000, "https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=900", { isNew: true, rating: 4.8, reviews: 33, variants: ["Lavender", "Oat"] }),
  p("pixel-grip", "Pixel Grip Controller", "Gaming", 599000, "https://images.pexels.com/photos/442576/pexels-photo-442576.jpeg?auto=compress&cs=tinysrgb&w=900", { oldPrice: 699000, discount: 14, rating: 4.7, reviews: 66, variants: ["Violet", "Black"] }),
  p("silk-screen", "Silk Screen Sunglasses", "Aksesori", 229000, "https://images.pexels.com/photos/701877/pexels-photo-701877.jpeg?auto=compress&cs=tinysrgb&w=900", { isNew: true, rating: 4.5, reviews: 19 }),
  p("cloud-case", "Cloud MagSafe Case", "Aksesori", 159000, "https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?auto=compress&cs=tinysrgb&w=900", { discount: 10, oldPrice: 179000, rating: 4.8, reviews: 208, variants: ["Lilac", "Clear"] }),
  p("notion-pack", "Notion Starter Pack", "Digital", 89000, "https://images.pexels.com/photos/5905445/pexels-photo-5905445.jpeg?auto=compress&cs=tinysrgb&w=900", { isNew: true, rating: 4.9, reviews: 41 }),
  p("ceramic-cup", "Ritual Ceramic Cup", "Home", 189000, "https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=900", { rating: 4.6, reviews: 48, variants: ["Dusk", "Pearl"] }),
  p("desk-mat", "Quiet Desk Mat", "Aksesori", 249000, "https://images.pexels.com/photos/205316/pexels-photo-205316.jpeg?auto=compress&cs=tinysrgb&w=900", { discount: 8, oldPrice: 269000, rating: 4.7, reviews: 77, variants: ["Plum", "Stone"] }),
  p("wrist-watch", "Tempo Minimal Watch", "Fashion", 749000, "https://images.pexels.com/photos/190819/pexels-photo-190819.jpeg?auto=compress&cs=tinysrgb&w=900", { featured: true, rating: 4.8, reviews: 36, variants: ["Silver", "Graphite"] }),
];

// Daftar produk sekarang reaktif: dimulai dari data contoh (seedProducts), lalu
// diganti dengan data dari server (lihat src/hooks/use-products.ts) begitu berhasil dimuat.
// Ini memastikan admin bisa menambah produk baru dan produk itu tersimpan permanen di server,
// terlihat oleh semua pengunjung — bukan hanya tersimpan di browser admin sendiri.
let productList: Product[] = seedProducts;
const productListeners = new Set<() => void>();

export const getProducts = () => productList;
export const setProducts = (list: Product[]) => {
  productList = list;
  productListeners.forEach((listener) => listener());
};
export const subscribeProducts = (listener: () => void) => {
  productListeners.add(listener);
  return () => productListeners.delete(listener);
};

export const getProduct = (id?: string) => getProducts().find((item) => item.id === id);
export const formatIDR = (amount: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
export const getCartSubtotal = (items: { productId: string; quantity: number }[]) => items.reduce((sum, item) => sum + (getProduct(item.productId)?.price ?? 0) * item.quantity, 0);
export const getCartDiscount = (items: { productId: string; quantity: number }[]) => items.reduce((sum, item) => {
  const product = getProduct(item.productId);
  return sum + ((product?.oldPrice ?? product?.price ?? 0) - (product?.price ?? 0)) * item.quantity;
}, 0);
export const getShipping = (subtotal: number) => subtotal === 0 || subtotal >= 500000 ? 0 : 25000;