import { Router } from 'express';
import type { z } from 'zod';
import { categorySchema, productSchema, customerSchema, orderSchema, orderStatusSchema, idSchema } from '@cafeteria/shared';
import { prisma, repositories } from '../repositories/records';
import { recordService, type Repository } from '../services/records';
import { recordController } from '../controllers/records';
import { validarBody } from '../middlewares/validarSchema';

function crud<T>(schema: z.ZodType<T, z.ZodTypeDef, unknown>, repository: Repository<T>) {
  const router = Router();
  const controller = recordController(recordService(repository));
  router.get('/', controller.list);
  router.get('/:id', controller.find);
  router.post('/', validarBody(schema), controller.create);
  router.put('/:id', validarBody(schema), controller.update);
  router.patch('/:id', validarBody(schema), controller.update);
  router.delete('/:id', controller.remove);
  return router;
}

export const categories = crud(categorySchema, repositories.categories);
export const products = crud(productSchema, repositories.products);
export const customers = crud(customerSchema, repositories.customers);
export const orders = crud(orderSchema, repositories.orders);
orders.patch('/:id/status', validarBody(orderStatusSchema), async (req, res) => {
  res.json(await prisma.order.update({ where: idSchema.parse(req.params), data: req.body }));
});
