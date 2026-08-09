import express from "express";
import cors from "cors";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const SEED_FILE = path.join(__dirname, "seed.json");

const PORT = Number(process.env.PORT) || 8787;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const TOKEN_TTL_MS = (Number(process.env.TOKEN_TTL_HOURS) || 12) * 60 * 60 * 1000;

if (!ADMIN_PASSWORD) {
  console.error(
    "ADMIN_PASSWORD belum diset. Buat file .env (lihat .env.example) lalu isi ADMIN_PASSWORD sebelum menjalankan server."
  );
  process.exit(1);
}

// --- Penyimpanan produk sederhana berbasis file JSON ---
function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(PRODUCTS_FILE)) {
    const seed = fs.readFileSync(SEED_FILE, "utf-8");
    fs.writeFileSync(PRODUCTS_FILE, seed);
  }
}

function readProducts() {
  ensureDataFile();
  return JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf-8"));
}

function writeProducts(list) {
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(list, null, 2));
}

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "") || "produk";
}

function uniqueId(base, list) {
  let id = base;
  let n = 2;
  while (list.some((p) => p.id === id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  return id;
}

// --- Sesi admin sederhana (token di memori server) ---
const sessions = new Map(); // token -> expiresAt

function createSession() {
  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  sessions.set(token, expiresAt);
  return { token, expiresAt };
}

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  const expiresAt = token ? sessions.get(token) : null;
  if (!token || !expiresAt || expiresAt < Date.now()) {
    if (token) sessions.delete(token);
    return res.status(401).json({ error: "Sesi admin tidak valid, silakan login lagi." });
  }
  // sliding expiry: perpanjang masa berlaku selama masih aktif dipakai
  sessions.set(token, Date.now() + TOKEN_TTL_MS);
  next();
}

// bersihkan token kedaluwarsa setiap 30 menit
setInterval(() => {
  const now = Date.now();
  for (const [token, expiresAt] of sessions) if (expiresAt < now) sessions.delete(token);
}, 30 * 60 * 1000);

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.get("/api/products", (_req, res) => {
  res.json(readProducts());
});

app.post("/api/admin/login", (req, res) => {
  const { password } = req.body || {};
  if (typeof password !== "string" || password.length === 0) {
    return res.status(400).json({ error: "Password wajib diisi." });
  }
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Password salah." });
  }
  const { token, expiresAt } = createSession();
  res.json({ token, expiresAt });
});

app.post("/api/admin/logout", requireAdmin, (req, res) => {
  const token = req.headers.authorization.slice(7);
  sessions.delete(token);
  res.json({ ok: true });
});

app.get("/api/admin/session", requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/products", requireAdmin, (req, res) => {
  const body = req.body || {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const price = Number(body.price);
  const image = typeof body.image === "string" ? body.image.trim() : "";

  if (!name) return res.status(400).json({ error: "Nama produk wajib diisi." });
  if (!category) return res.status(400).json({ error: "Kategori wajib diisi." });
  if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ error: "Harga tidak valid." });
  if (!image) return res.status(400).json({ error: "URL gambar wajib diisi." });

  const list = readProducts();
  const id = uniqueId(slugify(name), list);

  const oldPrice = Number(body.oldPrice) > price ? Number(body.oldPrice) : undefined;
  const discount = oldPrice ? Math.round((1 - price / oldPrice) * 100) : undefined;
  const variants = Array.isArray(body.variants)
    ? body.variants.map((v) => String(v).trim()).filter(Boolean)
    : typeof body.variants === "string"
    ? body.variants.split(",").map((v) => v.trim()).filter(Boolean)
    : undefined;

  const product = {
    id,
    name,
    category,
    price,
    ...(oldPrice ? { oldPrice, discount } : {}),
    rating: 5,
    reviews: 0,
    stock: Number.isFinite(Number(body.stock)) && Number(body.stock) >= 0 ? Number(body.stock) : 10,
    image,
    gallery: [image],
    description: typeof body.description === "string" && body.description.trim()
      ? body.description.trim()
      : "Produk pilihan dari Veloura.",
    specs: Array.isArray(body.specs) && body.specs.length
      ? body.specs.map(String)
      : ["Material premium", "Garansi toko 12 bulan", "Siap dikirim hari ini"],
    ...(variants && variants.length ? { variants } : {}),
    ...(body.isNew ? { isNew: true } : {}),
    ...(body.featured ? { featured: true } : {}),
  };

  list.unshift(product);
  writeProducts(list);
  res.status(201).json(product);
});

app.delete("/api/products/:id", requireAdmin, (req, res) => {
  const list = readProducts();
  const next = list.filter((p) => p.id !== req.params.id);
  if (next.length === list.length) return res.status(404).json({ error: "Produk tidak ditemukan." });
  writeProducts(next);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Veloura admin API jalan di http://localhost:${PORT}`);
});
