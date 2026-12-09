import { z } from "zod";

export const shipping = {
  standard: { name: "Standard delivery", price: 15000 },
  express: { name: "Express delivery", price: 30000 },
};
export type ShippingMethod = keyof typeof shipping;

export const addressSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(160),
  street: z.string().trim().min(3).max(180),
  city: z.string().trim().min(2).max(80),
  province: z.string().trim().min(2).max(80),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter a four-digit Philippine postal code"),
});

export const checkoutSchema = z
  .object({
    items: z
      .array(
        z.object({
          variantId: z.string().trim().min(1).max(100),
          quantity: z.number().int().min(1).max(10),
        }),
      )
      .min(1)
      .max(30),
    address: addressSchema,
    method: z.enum(["standard", "express"]),
    key: z.uuid(),
  })
  .refine(
    (value) =>
      new Set(value.items.map((item) => item.variantId)).size ===
      value.items.length,
    { message: "Each size may appear once", path: ["items"] },
  );

export type Checkout = z.infer<typeof checkoutSchema>;
export const shippingFee = (method: ShippingMethod, subtotal: number) =>
  method === "standard" && subtotal >= 600000 ? 0 : shipping[method].price;
