"use client";
import { useEffect } from "react";
import { actions, useShopDispatch, useShopping } from "@/components/providers";
import { z } from "zod";

const pending = z.object({
  id: z.uuid(),
  lines: z.array(
    z.object({ variantId: z.string(), quantity: z.number().int().positive() }),
  ),
});
export function StripeBagSettlement({ id }: { id: string }) {
  const { bag, ready } = useShopping();
  const dispatch = useShopDispatch();
  useEffect(() => {
    if (!ready) return;
    try {
      const stored = pending.safeParse(
        JSON.parse(sessionStorage.getItem("aurakicks-stripe-order") || "null"),
      );
      if (!stored.success || stored.data.id !== id) return;
      sessionStorage.removeItem("aurakicks-stripe-order");
      for (const line of stored.data.lines) {
        const match = bag.find((item) => item.variantId === line.variantId);
        if (!match) continue;
        const remaining = match.quantity - line.quantity;
        if (remaining > 0)
          dispatch(
            actions.quantity({
              variantId: line.variantId,
              quantity: remaining,
            }),
          );
        else dispatch(actions.remove(line.variantId));
      }
    } catch {}
  }, [bag, dispatch, id, ready]);
  return null;
}
