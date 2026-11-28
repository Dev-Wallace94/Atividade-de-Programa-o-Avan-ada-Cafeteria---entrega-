const json = (schema: object) => ({ content: { 'application/json': { schema } } });
const body = (schema: object) => ({ required: true, ...json(schema) });
const string = { type: 'string' };
const id = { type: 'integer', minimum: 1 };
const object = (properties: object, required: string[]) => ({ type: 'object', properties, required });
const credentials = { email: { type: 'string', format: 'email' }, password: { ...string, format: 'password' } };
const pathId = { name: 'id', in: 'path', required: true, schema: id };

function operation(summary: string, code: number, options: { schema?: object; private?: boolean; id?: boolean } = {}) {
  return {
    summary,
    security: options.private ? [{ bearerAuth: [] }] : [],
    ...(options.schema && { requestBody: body(options.schema) }),
    ...(options.id && { parameters: [pathId] }),
    responses: {
      [code]: { description: code === 204 ? 'Registro excluído' : 'Operação concluída' },
      ...(options.schema && { 400: { description: 'Dados inválidos' } }),
      ...(options.private && { 401: { description: 'Sessão inválida ou expirada' } }),
      ...(options.id && { 404: { description: 'Registro não encontrado' } }),
      ...(options.private && (options.schema || code === 204) && { 409: { description: 'Conflito no cadastro' } }),
    },
  };
}

const catalog = [
  { resource: 'categories', label: 'categoria', schema: object({ name: string }, ['name']) },
  { resource: 'products', label: 'produto', schema: object({
    name: string, description: string, price: { type: 'number', minimum: 0.01 }, categoryId: id,
  }, ['name', 'price', 'categoryId']) },
  { resource: 'customers', label: 'cliente', schema: object({
    name: string, email: credentials.email, phone: string,
  }, ['name', 'email']) },
];

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'API da Cafeteria', version: '1.0.0' },
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/health': { get: operation('Verificar a API', 200) },
    '/auth/register': { post: operation('Cadastrar usuário', 201, {
      schema: object({ name: string, ...credentials }, ['name', 'email', 'password']),
    }) },
    '/auth/login': { post: {
      ...operation('Entrar e obter o token JWT', 200, { schema: object(credentials, ['email', 'password']) }),
      responses: { 200: { description: 'Sessão criada' }, 400: { description: 'Dados inválidos' }, 401: { description: 'Credenciais inválidas' } },
    } },
    '/auth/me': { get: operation('Consultar a sessão atual', 200, { private: true }) },
    ...Object.fromEntries(catalog.flatMap(({ resource, label, schema }) => [
      ['/' + resource, {
        get: operation('Listar registros de ' + label, 200, { private: true }),
        post: operation('Cadastrar ' + label, 201, { schema, private: true }),
      }],
      ['/' + resource + '/{id}', {
        get: operation('Buscar ' + label + ' por ID', 200, { private: true, id: true }),
        put: operation('Editar ' + label, 200, { schema, private: true, id: true }),
        patch: operation('Editar ' + label, 200, { schema, private: true, id: true }),
        delete: operation('Excluir ' + label, 204, { private: true, id: true }),
      }],
    ])),
    '/orders': {
      get: operation('Listar pedidos', 200, { private: true }),
      post: operation('Criar pedido', 201, { private: true, schema: object({
        customerId: id,
        items: { type: 'array', minItems: 1, items: object({
          productId: id, quantity: { ...id, maximum: 999 },
        }, ['productId', 'quantity']) },
      }, ['customerId', 'items']) }),
    },
    '/orders/{id}/status': { patch: operation('Alterar status do pedido', 200, {
      private: true,
      id: true,
      schema: object({ status: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] } }, ['status']),
    }) },
    '/orders/{id}': {
      get: operation('Buscar pedido por ID', 200, { private: true, id: true }),
      ...Object.fromEntries(['put', 'patch'].map(method => [method, operation('Editar pedido', 200, {
        private: true, id: true, schema: object({
          customerId: id,
          items: { type: 'array', minItems: 1, items: object({
            productId: id, quantity: { ...id, maximum: 999 },
          }, ['productId', 'quantity']) },
        }, ['customerId', 'items']),
      })])),
      delete: operation('Excluir pedido', 204, { private: true, id: true }),
    },
  },
};
