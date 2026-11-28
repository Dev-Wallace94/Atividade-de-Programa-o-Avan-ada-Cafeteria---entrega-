import type { RequestHandler } from 'express';
import { idSchema } from '@cafeteria/shared';
import type { Repository } from '../services/records';

export function recordController<T>(service: Repository<T>) {
  const list: RequestHandler = async (_, res) => { res.json(await service.list()); };
  const find: RequestHandler = async (req, res) => {
    const record = await service.find(idSchema.parse(req.params).id);
    if (!record) { res.status(404).json({ message: 'Registro não encontrado.' }); return; }
    res.json(record);
  };
  const create: RequestHandler = async (req, res) => {
    res.status(201).json(await service.create(req.body));
  };
  const update: RequestHandler = async (req, res) => {
    res.json(await service.update(idSchema.parse(req.params).id, req.body));
  };
  const remove: RequestHandler = async (req, res) => {
    await service.remove(idSchema.parse(req.params).id);
    res.sendStatus(204);
  };
  return { list, find, create, update, remove };
}
