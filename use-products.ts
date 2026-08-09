import { useSyncExternalStore } from "react";
import { getProducts, subscribeProducts } from "@/data";

// Berlangganan ke daftar produk global. Komponen yang memakai hook ini akan
// otomatis re-render saat produk baru berhasil dimuat dari server atau
// ditambahkan oleh admin.
export function useProducts() {
  return useSyncExternalStore(subscribeProducts, getProducts);
}
