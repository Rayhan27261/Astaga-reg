import { useCallback, useEffect, useMemo, useState } from "react";
import { getCartDiscount, getCartSubtotal, getProduct, getShipping, type CartItem, type Order, type User } from "@/data";

const read = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
};

export function useStore() {
  const [cart, setCart] = useState<CartItem[]>(() => read("veloura-cart", []));
  const [wishlist, setWishlist] = useState<string[]>(() => read("veloura-wishlist", []));
  const [user, setUser] = useState<User | null>(() => read("veloura-user", null));
  const [orders, setOrders] = useState<Order[]>(() => read("veloura-orders", []));
  const [toast, setToast] = useState("");

  useEffect(() => localStorage.setItem("veloura-cart", JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem("veloura-wishlist", JSON.stringify(wishlist)), [wishlist]);
  useEffect(() => localStorage.setItem("veloura-user", JSON.stringify(user)), [user]);
  useEffect(() => localStorage.setItem("veloura-orders", JSON.stringify(orders)), [orders]);
  useEffect(() => { if (!toast) return; const id = window.setTimeout(() => setToast(""), 2600); return () => window.clearTimeout(id); }, [toast]);

  const notify = useCallback((message: string) => setToast(message), []);
  const addToCart = useCallback((productId: string, variant?: string) => {
    setCart((items) => {
      const found = items.find((item) => item.productId === productId && item.variant === variant);
      return found ? items.map((item) => item === found ? { ...item, quantity: item.quantity + 1 } : item) : [...items, { productId, quantity: 1, variant }];
    });
    notify("Ditambahkan ke keranjang");
  }, [notify]);
  const changeQuantity = useCallback((productId: string, quantity: number, variant?: string) => {
    setCart((items) => quantity < 1 ? items.filter((item) => !(item.productId === productId && item.variant === variant)) : items.map((item) => item.productId === productId && item.variant === variant ? { ...item, quantity } : item));
  }, []);
  const toggleWish = useCallback((productId: string) => {
    setWishlist((items) => items.includes(productId) ? items.filter((id) => id !== productId) : [...items, productId]);
    notify(wishlist.includes(productId) ? "Dihapus dari wishlist" : "Disimpan ke wishlist");
  }, [notify, wishlist]);
  const createOrder = useCallback((customer: User & { address: string; city: string; phone: string; note?: string }, payment: string) => {
    const subtotal = getCartSubtotal(cart);
    const discount = getCartDiscount(cart);
    const shipping = getShipping(subtotal);
    const total = subtotal - discount + shipping;
    const order: Order = { orderNumber: `VL-${Date.now().toString().slice(-7)}`, items: cart, customer, payment, subtotal, discount, shipping, total, createdAt: new Date().toISOString() };
    setOrders((old) => [order, ...old]); setCart([]); return order;
  }, [cart]);
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartTotal = useMemo(() => getCartSubtotal(cart), [cart]);
  const cartDiscount = useMemo(() => getCartDiscount(cart), [cart]);
  const shipping = useMemo(() => getShipping(cartTotal), [cartTotal]);
  const grandTotal = cartTotal - cartDiscount + shipping;
  return { cart, wishlist, user, orders, toast, setUser, notify, addToCart, changeQuantity, toggleWish, createOrder, cartCount, cartTotal, cartDiscount, shipping, grandTotal };
}