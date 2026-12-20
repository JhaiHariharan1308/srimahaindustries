"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPersistentList, type PersistentList } from "@/lib/persistent-store";
import type { EnquiryCartItem, Product, SessionUser } from "@/lib/types";
import { MAX_QUANTITY } from "@/lib/validate";

export interface SiteSettings {
  whatsapp_number: string;
  phone_primary: string;
  phone_secondary: string;
  email: string;
  address: string;
}

export const MAX_COMPARE = 3;

interface StoreContextValue {
  cart: EnquiryCartItem[];
  addToCart: (product: Product, qty?: number) => void;
  removeFromCart: (productId: number) => void;
  updateCartQty: (productId: number, qty: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  compareList: Product[];
  toggleCompare: (product: Product) => void;
  clearCompare: () => void;
  wishlistIds: number[];
  toggleWishlist: (productId: number) => Promise<void>;
  settings: SiteSettings;
  user: SessionUser | null;
  notify: (message: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const cartStore = createPersistentList<EnquiryCartItem>("srimaha_cart");
const compareStore = createPersistentList<Product>("srimaha_compare");

function useList<T>(store: PersistentList<T>): T[] {
  return useSyncExternalStore(store.subscribe, store.get, store.getServer);
}

function toCartItem(product: Product, quantity: number): EnquiryCartItem {
  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    model: product.model,
    motorSpec: product.motor_spec,
    capacity: product.capacity,
    price: product.price,
    gstRate: product.gst_rate,
    imageUrl: product.images[0]?.image_url || "/brand/logo.png",
    quantity,
  };
}

const clampQty = (qty: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.floor(qty) || 1));

const removeFromCart = (productId: number) =>
  cartStore.set((prev) => prev.filter((i) => i.productId !== productId));
const updateCartQty = (productId: number, qty: number) =>
  cartStore.set((prev) =>
    prev.map((i) => (i.productId === productId ? { ...i, quantity: clampQty(qty) } : i))
  );
const clearCart = () => cartStore.set(() => []);
const clearCompare = () => compareStore.set(() => []);

export function StoreProvider({
  settings,
  user,
  children,
}: {
  settings: SiteSettings;
  user: SessionUser | null;
  children: React.ReactNode;
}) {
  const cart = useList(cartStore);
  const compareList = useList(compareStore);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = useCallback((message: string) => {
    clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = setTimeout(() => setNotice(""), 3500);
  }, []);

  useEffect(() => {
    fetch("/api/wishlist")
      .then((r) => r.json())
      .then((d) => Array.isArray(d.productIds) && setWishlistIds(d.productIds))
      .catch(() => {});

    // Saved machines may be days old: bring prices up to date and drop any no longer sold.
    const ids = new Set([
      ...cartStore.get().map((i) => i.productId),
      ...compareStore.get().map((p) => p.id),
    ]);
    if (ids.size === 0) return;
    fetch(`/api/products?ids=${[...ids].join(",")}&limit=200`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { products: Product[] }) => {
        const fresh = new Map(d.products.map((p) => [p.id, p]));
        const keep = (id: number) => !ids.has(id) || fresh.has(id);
        cartStore.set((prev) =>
          prev
            .filter((i) => keep(i.productId))
            .map((i) => {
              const p = fresh.get(i.productId);
              return p ? toCartItem(p, i.quantity) : i;
            })
        );
        compareStore.set((prev) =>
          prev.filter((p) => keep(p.id)).map((p) => fresh.get(p.id) ?? p)
        );
      })
      .catch(() => {});
  }, []);

  const addToCart = useCallback((product: Product, qty = 1) => {
    cartStore.set((prev) =>
      prev.some((i) => i.productId === product.id)
        ? prev.map((i) =>
            i.productId === product.id ? { ...i, quantity: clampQty(i.quantity + qty) } : i
          )
        : [...prev, toCartItem(product, clampQty(qty))]
    );
    setIsCartOpen(true);
  }, []);

  const toggleCompare = useCallback(
    (product: Product) => {
      const list = compareStore.get();
      if (list.some((p) => p.id === product.id)) {
        compareStore.set((prev) => prev.filter((p) => p.id !== product.id));
      } else if (list.length >= MAX_COMPARE) {
        notify(`You can compare up to ${MAX_COMPARE} machines. Remove one first.`);
      } else {
        compareStore.set((prev) => [...prev, product]);
      }
    },
    [notify]
  );

  const toggleWishlist = useCallback(
    async (productId: number) => {
      try {
        const res = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setWishlistIds(data.productIds);
      } catch {
        notify("Your wishlist could not be updated. Please try again.");
      }
    },
    [notify]
  );

  const value = useMemo(
    () => ({
      cart,
      addToCart,
      removeFromCart,
      updateCartQty,
      clearCart,
      isCartOpen,
      setIsCartOpen,
      compareList,
      toggleCompare,
      clearCompare,
      wishlistIds,
      toggleWishlist,
      settings,
      user,
      notify,
    }),
    [cart, addToCart, isCartOpen, compareList, toggleCompare, wishlistIds, toggleWishlist, settings, user, notify]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 top-20 z-50 flex justify-center"
      >
        {notice && (
          <p className="rounded-md bg-charcoal px-4 py-3 text-sm font-semibold text-white shadow-lg">
            {notice}
          </p>
        )}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
