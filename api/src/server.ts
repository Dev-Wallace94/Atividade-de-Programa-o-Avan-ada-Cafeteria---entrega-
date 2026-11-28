import express from 'express';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import swaggerUi from 'swagger-ui-express';
import { openapi } from './openapi';
import { categories, products, customers, orders } from './routes/records';
import { prisma } from './repositories/records';
import { validarBody } from './middlewares/validarSchema';
import { loginSchema, registerSchema } from '@cafeteria/shared';

if (existsSync('.env')) loadEnvFile();
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error('Configure JWT_SECRET no ambiente do backend.');
const app = express();
app.use(cors()); app.use(express.json());
app.get('/health', (_, res) => res.json({ ok: true }));
const requireSession: express.RequestHandler = async (req, res, next) => {
  const token = /^Bearer (\S+)$/i.exec(req.get('authorization') ?? '')?.[1];
  let userId: number;
  try {
    if (!token) throw new Error('Token ausente');
    const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    userId = typeof payload === 'string' ? NaN : Number(payload.sub);
    if (!Number.isSafeInteger(userId) || userId <= 0) throw new Error('Sessão inválida');
  } catch {
    res.status(401).json({ message: 'Sessão inválida ou expirada' });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });
  if (!user) {
    res.status(401).json({ message: 'Sessão inválida ou expirada' });
    return;
  }
  res.locals.user = user;
  next();
};
app.use(['/categories', '/products', '/customers', '/orders'], requireSession);
app.use('/categories', categories);
app.use('/products', products);
app.use('/customers', customers);
app.use('/orders', orders);
app.post('/auth/register', validarBody(registerSchema), async (req,res)=>{ const data=req.body; const passwordHash=await bcrypt.hash(data.password,10); const user=await prisma.user.create({data:{name:data.name,email:data.email,passwordHash}}); res.status(201).json({id:user.id,name:user.name,email:user.email}); });
app.post('/auth/login', validarBody(loginSchema), async (req, res) => {
  const data = req.body;
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
    res.status(401).json({ message: 'Credenciais inválidas' });
    return;
  }
  const token = jwt.sign({}, jwtSecret, { subject: String(user.id), expiresIn: '8h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});
app.get('/auth/me', requireSession, (_, res) => res.json(res.locals.user));
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof z.ZodError) {
    res.status(400).json({ message: 'Dados inválidos', issues: error.issues });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const responses: Record<string, [number, string]> = {
      P2002: [409, 'Já existe um registro com esse valor.'],
      P2003: [409, 'O registro está vinculado a outro cadastro ou a referência não existe.'],
      P2025: [404, 'Registro não encontrado.'],
    };
    const response = responses[error.code];
    if (response) {
      res.status(response[0]).json({ message: response[1] });
      return;
    }
  }
  res.status(500).json({ message: 'Erro interno' });
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));
app.listen(Number(process.env.PORT||3333),()=>console.log('API em http://localhost:3333'));
