import { PrismaClient } from '@prisma/client';
import type { CategoryInput, ProductInput, CustomerInput, OrderInput } from '@cafeteria/shared';

export const prisma = new PrismaClient();

const orderRelations = { customer: true, items: { include: { product: true } } } as const;
export const repositories = {
  categories: {
    list: () => prisma.category.findMany({ orderBy: { name: 'asc' } }),
    find: (id: number) => prisma.category.findUnique({ where: { id } }),
    create: (data: CategoryInput) => prisma.category.create({ data }),
    update: (id: number, data: CategoryInput) => prisma.category.update({ where: { id }, data }),
    remove: (id: number) => prisma.category.delete({ where: { id } }),
  },
  products: {
    list: () => prisma.product.findMany({ orderBy: { name: 'asc' }, include: { category: true } }),
    find: (id: number) => prisma.product.findUnique({ where: { id }, include: { category: true } }),
    create: (data: ProductInput) => prisma.product.create({ data }),
    update: (id: number, data: ProductInput) => prisma.product.update({ where: { id }, data }),
    remove: (id: number) => prisma.product.delete({ where: { id } }),
  },
  customers: {
    list: () => prisma.customer.findMany({ orderBy: { name: 'asc' } }),
    find: (id: number) => prisma.customer.findUnique({ where: { id } }),
    create: (data: CustomerInput) => prisma.customer.create({ data }),
    update: (id: number, data: CustomerInput) => prisma.customer.update({ where: { id }, data }),
    remove: (id: number) => prisma.customer.delete({ where: { id } }),
  },
  orders: {
    list: () => prisma.order.findMany({ include: orderRelations, orderBy: { createdAt: 'desc' } }),
    find: (id: number) => prisma.order.findUnique({ where: { id }, include: orderRelations }),
    create: ({ customerId, items }: OrderInput) => prisma.order.create({
      data: { customerId, items: { create: items } }, include: orderRelations,
    }),
    update: (id: number, { customerId, items }: OrderInput) => prisma.order.update({
      where: { id }, data: { customerId, items: { deleteMany: {}, create: items } }, include: orderRelations,
    }),
    remove: (id: number) => prisma.$transaction([
      prisma.orderItem.deleteMany({ where: { orderId: id } }),
      prisma.order.delete({ where: { id } }),
    ]),
  },
};
