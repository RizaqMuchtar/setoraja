"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type CartItem = {
  rewardId: string;
  itemName: string;
  pointCost: number;
  imageUrl: string | null;
  stock: number;
  quantity: number;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  total: number;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  setQuantity: (rewardId: string, qty: number) => void;
  removeItem: (rewardId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_PREFIX = "setoraja_resident_cart";

/**
 * Keranjang disimpan per-warga (kunci localStorage mengandung residentId)
 * supaya cart tiap akun tidak saling bercampur.
 *
 * State menyimpan `key` pemilik data, sehingga saat akun berganti,
 * data lama tidak pernah ikut tertulis ke kunci akun baru.
 */
type StoredCart = { key: string; items: CartItem[] };

export function CartProvider({
  residentId,
  children,
}: {
  residentId: string;
  children: React.ReactNode;
}) {
  const storageKey = `${STORAGE_PREFIX}:${residentId}`;
  const [stored, setStored] = useState<StoredCart | null>(null);

  // Hanya pakai data kalau memang milik akun yang sedang aktif.
  const items = stored?.key === storageKey ? stored.items : [];

  // Muat keranjang milik akun ini.
  useEffect(() => {
    let loaded: CartItem[] = [];
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) loaded = JSON.parse(raw) as CartItem[];
    } catch {
      // abaikan data korup
    }
    setStored({ key: storageKey, items: loaded });
  }, [storageKey]);

  // Simpan hanya kalau data memang milik akun ini.
  useEffect(() => {
    if (!stored || stored.key !== storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(stored.items));
    } catch {
      // abaikan quota error
    }
  }, [stored, storageKey]);

  const update = useCallback(
    (updater: (prev: CartItem[]) => CartItem[]) => {
      setStored((prev) => {
        const current = prev && prev.key === storageKey ? prev.items : [];
        return { key: storageKey, items: updater(current) };
      });
    },
    [storageKey]
  );

  const value = useMemo<CartContextValue>(() => {
    const addItem: CartContextValue["addItem"] = (item, qty = 1) => {
      update((prev) => {
        const existing = prev.find((i) => i.rewardId === item.rewardId);
        if (existing) {
          return prev.map((i) =>
            i.rewardId === item.rewardId
              ? { ...i, quantity: Math.min(i.quantity + qty, i.stock) }
              : i
          );
        }
        return [...prev, { ...item, quantity: Math.min(qty, item.stock) }];
      });
    };

    const setQuantity: CartContextValue["setQuantity"] = (rewardId, qty) => {
      update((prev) =>
        prev.map((i) =>
          i.rewardId === rewardId
            ? { ...i, quantity: Math.max(1, Math.min(qty, i.stock)) }
            : i
        )
      );
    };

    const removeItem: CartContextValue["removeItem"] = (rewardId) => {
      update((prev) => prev.filter((i) => i.rewardId !== rewardId));
    };

    const clear = () => update(() => []);

    return {
      items,
      count: items.reduce((acc, i) => acc + i.quantity, 0),
      total: items.reduce((acc, i) => acc + i.pointCost * i.quantity, 0),
      addItem,
      setQuantity,
      removeItem,
      clear,
    };
  }, [items, update]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus dipakai di dalam CartProvider");
  return ctx;
}
