import { z } from 'zod';

export const orderSchema = z.object({
  customerId: z.number().int().positive(),
  items: z.array(z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(999),
  })).min(1),
});
export type OrderInput = z.infer<typeof orderSchema>;
export const orderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']),
});

export const idSchema = z.object({ id: z.coerce.number().int().positive() });
export const categorySchema = z.object({ name: z.string().trim().min(2).max(80) });
export const productSchema = z.object({ name: z.string().trim().min(2).max(120), description: z.string().trim().max(500).optional(), price: z.coerce.number().positive(), categoryId: z.coerce.number().int().positive() });
export const customerSchema = z.object({ name: z.string().trim().min(2).max(120), email: z.string().email(), phone: z.string().trim().min(8).max(30).optional() });
export const registerSchema = z.object({ name: z.string().trim().min(2).max(120), email: z.string().email(), password: z.string().min(6).max(72) });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export type CategoryInput = z.infer<typeof categorySchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type CustomerInput = z.infer<typeof customerSchema>;
