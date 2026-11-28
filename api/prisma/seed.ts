import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
const prisma = new PrismaClient();
async function main() {
  await prisma.category.createMany({ data: [{ name: 'Cafés' }, { name: 'Salgados' }, { name: 'Doces' }], skipDuplicates: true });
  const category = await prisma.category.findFirstOrThrow({ where: { name: 'Cafés' } });
  const productData = { name: 'Café coado', price: 6.5, categoryId: category.id };
  const product = await prisma.product.findFirst({
    where: { name: productData.name, categoryId: category.id },
  }) ?? await prisma.product.create({ data: productData });
  const customer = await prisma.customer.upsert({
    where: { email: 'cliente@cafeteria.local' },
    update: {},
    create: { name: 'Cliente de demonstração', email: 'cliente@cafeteria.local' },
  });
  const demoOrder = await prisma.order.findFirst({
    where: { customerId: customer.id, items: { some: { productId: product.id } } },
  });
  if (!demoOrder) {
    await prisma.order.create({
      data: { customerId: customer.id, items: { create: { productId: product.id, quantity: 2 } } },
    });
  }
  await prisma.user.upsert({ where: { email: 'admin@cafeteria.local' }, update: {}, create: { name: 'Administrador', email: 'admin@cafeteria.local', passwordHash: await bcrypt.hash('123456', 10) } });
}
main().finally(() => prisma.$disconnect());
