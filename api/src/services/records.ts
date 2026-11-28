export type Repository<T> = {
  list(): Promise<unknown>;
  find(id: number): Promise<unknown>;
  create(data: T): Promise<unknown>;
  update(id: number, data: T): Promise<unknown>;
  remove(id: number): Promise<unknown>;
};

export function recordService<T>(repository: Repository<T>) {
  return {
    ...repository,
    async find(id: number) {
      const record = await repository.find(id);
      return record ?? null;
    },
  };
}
