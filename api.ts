const RAW_BASE = import.meta.env.VITE_API_URL as string | undefined;
export const API_BASE = (RAW_BASE ? RAW_BASE.replace(/\/$/, "") : "http://localhost:8787");

const TOKEN_KEY = "veloura-admin-token";
const EXPIRES_KEY = "veloura-admin-expires";

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Permintaan gagal (${res.status})`);
  }
  if (res.status === 204) return null as T;
  return res.json() as Promise<T>;
}

export async function fetchProducts() {
  return apiFetch<import("@/data").Product[]>("/api/products");
}

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function isAdminLoggedIn(): boolean {
  const expiresAt = Number(localStorage.getItem(EXPIRES_KEY) || 0);
  return Boolean(getAdminToken()) && Date.now() < expiresAt;
}

export function logoutAdmin() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRES_KEY);
}

export async function loginAdmin(password: string): Promise<void> {
  const data = await apiFetch<{ token: string; expiresAt: number }>("/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(EXPIRES_KEY, String(data.expiresAt));
}

async function authFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAdminToken();
  if (!token) throw new Error("Belum login sebagai admin.");
  try {
    return await apiFetch<T>(path, {
      ...options,
      headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` },
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes("401")) logoutAdmin();
    throw err;
  }
}

export async function verifyAdminSession(): Promise<boolean> {
  if (!isAdminLoggedIn()) return false;
  try {
    await authFetch("/api/admin/session");
    return true;
  } catch {
    logoutAdmin();
    return false;
  }
}

export type NewProductInput = {
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  image: string;
  description?: string;
  stock?: number;
  variants?: string;
  isNew?: boolean;
  featured?: boolean;
};

export async function addProductApi(payload: NewProductInput) {
  return authFetch<import("@/data").Product>("/api/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteProductApi(id: string) {
  return authFetch<{ ok: true }>(`/api/products/${id}`, { method: "DELETE" });
}
