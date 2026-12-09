"use client";

import {
  configureStore,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider, useDispatch, useSelector } from "react-redux";
import { useEffect, useState, createContext, useContext } from "react";
import type { Product } from "@/lib/catalog";

export interface BagLine {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  price: number;
  quantity: number;
}
interface Shopping {
  bag: BagLine[];
  wishlist: string[];
  ready: boolean;
}
const initial: Shopping = { bag: [], wishlist: [], ready: false };
const shopping = createSlice({
  name: "shopping",
  initialState: initial,
  reducers: {
    hydrate(state, action: PayloadAction<Pick<Shopping, "bag" | "wishlist">>) {
      Object.assign(state, action.payload, { ready: true });
    },
    add(state, action: PayloadAction<BagLine>) {
      const existing = state.bag.find(
        (item) => item.variantId === action.payload.variantId,
      );
      if (existing) existing.quantity = Math.min(existing.quantity + 1, 10);
      else state.bag.push(action.payload);
    },
    quantity(
      state,
      action: PayloadAction<{ variantId: string; quantity: number }>,
    ) {
      const item = state.bag.find(
        (row) => row.variantId === action.payload.variantId,
      );
      if (item)
        item.quantity = Math.max(1, Math.min(10, action.payload.quantity));
    },
    remove(state, action: PayloadAction<string>) {
      state.bag = state.bag.filter((item) => item.variantId !== action.payload);
    },
    clear(state) {
      state.bag = [];
    },
    toggle(state, action: PayloadAction<string>) {
      const id = action.payload;
      state.wishlist = state.wishlist.includes(id)
        ? state.wishlist.filter((item) => item !== id)
        : [...state.wishlist, id];
    },
    wishlist(state, action: PayloadAction<string[]>) {
      state.wishlist = [...new Set(action.payload)];
    },
  },
});
export const actions = shopping.actions;
const serverState = {shopping: initial};
const createStore = () =>
  configureStore({ reducer: { shopping: shopping.reducer } });
type Store = ReturnType<typeof createStore>;
export const useShopping = () =>
  useSelector((state: ReturnType<Store["getState"]>) => state.shopping);
export const useShopDispatch = useDispatch.withTypes<Store["dispatch"]>();
export function bagLine(
  product: Product,
  variant: Product["variants"][number],
): BagLine {
  return {
    variantId: variant.id,
    productId: product.id,
    slug: product.slug,
    name: product.name,
    image: product.image,
    size: variant.size,
    price: product.price,
    quantity: 1,
  };
}

const Ui = createContext<{
  bagOpen: boolean;
  hasAccount: boolean;
  setBagOpen: (open: boolean) => void;
  notify: (message: string) => void;
} | null>(null);
export function useUi() {
  const value = useContext(Ui);
  if (!value) throw new Error("Shopping UI requires Providers");
  return value;
}

export function Providers({
  children,
  accountId,
}: {
  children: React.ReactNode;
  accountId?: string;
}) {
  const [store] = useState(createStore);
  const [client] = useState(() => new QueryClient());
  const [bagOpen, setBagOpen] = useState(false);
  const [notice, notify] = useState("");
  useEffect(() => {
    const storageKey = "aurakicks-shopping-v1";
    const accountKey = accountId ? "aurakicks-wishlist-" + accountId : null;
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || "{}");
      const bag = Array.isArray(raw.bag)
        ? raw.bag.filter(
            (x: BagLine | null) =>
              x &&
              typeof x.variantId === "string" &&
              typeof x.name === "string" &&
              typeof x.slug === "string" &&
              typeof x.image === "string" &&
              (x.image.startsWith("/assets/") ||
                /^\/api\/product-image\/[\da-f-]{36}\.webp$/.test(x.image)) &&
              Number.isSafeInteger(x.price) &&
              x.price > 0 &&
              Number.isInteger(x.quantity) &&
              x.quantity >= 1 &&
              x.quantity <= 10,
          )
        : [];
      const wishlist = Array.isArray(raw.wishlist)
        ? raw.wishlist.filter((x: unknown) => typeof x === "string")
        : [];
      store.dispatch(
        actions.hydrate({
          bag,
          wishlist: accountKey
            ? (JSON.parse(localStorage.getItem(accountKey) || "[]") as string[])
            : wishlist,
        }),
      );
    } catch {
      store.dispatch(actions.hydrate({ bag: [], wishlist: [] }));
    }
    const stop = store.subscribe(() => {
      try {
        const { bag, wishlist } = store.getState().shopping;
        const guest = accountKey
          ? JSON.parse(localStorage.getItem(storageKey) || "{}").wishlist || []
          : wishlist;
        localStorage.setItem(
          storageKey,
          JSON.stringify({ bag, wishlist: guest }),
        );
        if (accountKey)
          localStorage.setItem(accountKey, JSON.stringify(wishlist));
      } catch {}
    });
    const loadWishlist = async () => {
      if (!accountKey) return;
      try {
        const raw = JSON.parse(localStorage.getItem(storageKey) || "{}");
        const guest = Array.isArray(raw.wishlist)
          ? raw.wishlist
              .filter((value: unknown) => typeof value === "string")
              .slice(0, 120)
          : [];
        const result = await fetch("/api/wishlist", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ merge: guest }),
        });
        if (result.ok) {
          const ids = (await result.json()) as string[];
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              bag: store.getState().shopping.bag,
              wishlist: [],
            }),
          );
          store.dispatch(actions.wishlist(ids));
        }
      } catch {}
    };
    void loadWishlist();
    return stop;
  }, [store, accountId]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <Provider store={store} serverState={serverState}>
      <QueryClientProvider client={client}>
        <Ui.Provider value={{ bagOpen, setBagOpen, notify, hasAccount: Boolean(accountId) }}>
          {children}
          <div
            className={notice ? "toast" : "sr-only"}
            role="status"
            aria-live="polite"
          >
            {notice}
          </div>
        </Ui.Provider>
      </QueryClientProvider>
    </Provider>
  );
}
