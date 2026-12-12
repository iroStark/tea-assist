import { Router, type Request, type Response, type NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Op } from 'sequelize';
import { z } from 'zod';
import { db, models as m } from '../database/models';
import { config, emailEnabled } from '../config/index';
import { decrypt, encrypt, hash, secret } from '../security/crypto';
import { fail, payload, audit, AppError } from './http';
import { sendMail } from '../integrations/mail';
import {
  registerSchema,
  loginSchema,
  emailSchema,
  passwordSchema,
  text,
  roleLabels,
} from '../../../../packages/contracts/src';
export const publicUser = (u: any) => ({
  id: u.id,
  nome: decrypt(u.nome),
  email: u.email,
  perfil: u.perfil,
  estado: u.estado,
  email_verificado: u.email_verificado,
});
const cookieName = 'tea_refresh';
const cookieOptions = {
  httpOnly: true,
  secure: config.production,
  sameSite: 'strict' as const,
  path: '/api/v1/auth',
  maxAge: 7 * 86400000,
};
async function newSession(user: any, res: Response) {
  const token = secret();
  const session = await m.sessoes.create({
    utilizador_id: user.id,
    token_hash: hash(token),
    expira_em: new Date(Date.now() + 7 * 86400000),
  });
  res.cookie(cookieName, token, cookieOptions);
  return {
    token: jwt.sign({ sid: session.id }, config.JWT_SECRET, {
      subject: user.id,
      expiresIn: '15m',
      issuer: 'tea-assist',
      audience: 'tea-web',
    }),
    user: publicUser(user),
  };
}
export async function authenticated(req: Request, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token)
    return next(
      new (await import('./http')).AppError(401, 'SESSION', 'Entre na sua conta para continuar.'),
    );
  try {
    const claims = jwt.verify(token, config.JWT_SECRET, {
      issuer: 'tea-assist',
      audience: 'tea-web',
    }) as jwt.JwtPayload;
    const session = await m.sessoes.findOne({
      where: {
        id: claims.sid,
        utilizador_id: claims.sub,
        revogado_em: null,
        expira_em: { [Op.gt]: new Date() },
      },
    });
    const user = await m.utilizadores.findByPk(claims.sub);
    if (!session || !user || user.estado === 'bloqueado')
      return fail(401, 'SESSION', 'A sessão terminou. Entre novamente.');
    req.user = user;
    req.sessionId = session.id;
    next();
  } catch {
    next(
      new (await import('./http')).AppError(401, 'SESSION', 'A sessão terminou. Entre novamente.'),
    );
  }
}
export function professional(req: Request, _res: Response, next: NextFunction) {
  if (req.user.perfil !== 'profissional' || req.user.estado !== 'activo')
    return next(new AppError(403, 'ROLE', 'É necessária uma conta profissional verificada.'));
  next();
}
export function admin(req: Request, _res: Response, next: NextFunction) {
  if (req.user.perfil !== 'administrador')
    return next(new AppError(403, 'ROLE', 'Acesso reservado à administração.'));
  next();
}
async function accountToken(user: any, tipo: string) {
  const token = secret();
  await m.tokens_conta.create({
    utilizador_id: user.id,
    tipo,
    token_hash: hash(token),
    expira_em: new Date(Date.now() + 3600000),
  });
  return token;
}
export const authRouter = Router();
authRouter.use((req, _res, next) => {
  if (
    !emailEnabled &&
    ['/registo', '/recuperacao', '/redefinicao', '/verificacao'].includes(req.path)
  )
    return fail(
      503,
      'EMAIL_DISABLED',
      'Esta função está temporariamente desactivada. Utilize uma conta existente.',
    );
  next();
});
authRouter.post('/registo', async (req, res) => {
  const data = registerSchema.parse(req.body);
  if (await m.utilizadores.findOne({ where: { email: data.email } }))
    return fail(409, 'ACCOUNT', 'Não foi possível criar a conta com estes dados.');
  const user = await m.utilizadores.create({
    nome: encrypt(data.nome),
    email: data.email,
    senha_hash: await bcrypt.hash(data.password, 12),
    perfil: data.perfil,
    estado: data.perfil === 'cuidador' ? 'activo' : 'pendente',
  });
  const token = await accountToken(user, 'verificacao');
  await sendMail(
    user.email,
    'Verifique a sua conta TEA ASSIST',
    `${config.APP_ORIGIN}/verificar-email#${token}`,
  );
  await audit(user.id, 'conta.registada');
  payload(res, await newSession(user, res), 201);
});
authRouter.post('/login', async (req, res) => {
  const data = loginSchema.parse(req.body);
  const user = await m.utilizadores.findOne({ where: { email: data.email } });
  const okay = await bcrypt.compare(
    data.password,
    user?.senha_hash ?? '$2b$12$CAWEW/PHJMmgdzNVLBQvYedGCxVHSMUv3BDckWaCjyTJzXnjA1KKG',
  );
  if (!user || !okay || user.estado === 'bloqueado')
    return fail(401, 'CREDENTIALS', 'Email ou palavra-passe incorrectos.');
  await audit(user.id, 'sessao.iniciada');
  payload(res, await newSession(user, res));
});
authRouter.post('/demo', async (req, res) => {
  if (!config.demo) return fail(404, 'NOT_FOUND', 'Página não encontrada.');
  const role = z
    .enum(['profissional', 'cuidador', 'administrador'])
    .parse(req.body.perfil ?? 'profissional');
  const user = await m.utilizadores.findOne({ where: { email: `${role}@demo.tea-assist.local` } });
  if (!user) return fail(503, 'DEMO', 'Execute a preparação dos dados de demonstração.');
  payload(res, await newSession(user, res));
});
authRouter.post('/refresh', async (req, res) => {
  const raw = req.cookies[cookieName];
  if (!raw) return fail(401, 'SESSION', 'A sessão terminou.');
  let user: any;
  let rotated: string = '';
  let sessionId = '';
  await db.transaction(async (transaction) => {
    const session = await m.sessoes.findOne({
      where: { token_hash: hash(raw), revogado_em: null, expira_em: { [Op.gt]: new Date() } },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!session) return fail(401, 'SESSION', 'A sessão terminou.');
    user = await m.utilizadores.findByPk(session.utilizador_id, { transaction });
    if (!user || user.estado === 'bloqueado') return fail(401, 'SESSION', 'A sessão terminou.');
    rotated = secret();
    sessionId = session.id;
    await session.update({ token_hash: hash(rotated) }, { transaction });
  });
  res.cookie(cookieName, rotated, cookieOptions);
  payload(res, {
    token: jwt.sign({ sid: sessionId }, config.JWT_SECRET, {
      subject: user.id,
      expiresIn: '15m',
      issuer: 'tea-assist',
      audience: 'tea-web',
    }),
    user: publicUser(user),
  });
});
authRouter.post('/logout', async (req, res) => {
  if (req.cookies[cookieName])
    await m.sessoes.update(
      { revogado_em: new Date() },
      { where: { token_hash: hash(req.cookies[cookieName]) } },
    );
  res.clearCookie(cookieName, { ...cookieOptions, maxAge: undefined });
  payload(res, { ok: true });
});
authRouter.post('/recuperacao', async (req, res) => {
  const email = emailSchema.parse(req.body.email);
  const user = await m.utilizadores.findOne({ where: { email } });
  if (user) {
    const token = await accountToken(user, 'recuperacao');
    await sendMail(
      email,
      'Recuperar acesso ao TEA ASSIST',
      `${config.APP_ORIGIN}/redefinir-palavra-passe#${token}`,
    );
  }
  payload(res, { message: 'Se a conta existir, receberá as instruções de recuperação.' });
});
for (const tipo of ['verificacao', 'recuperacao'])
  authRouter.post(tipo === 'verificacao' ? '/verificacao' : '/redefinicao', async (req, res) => {
    const token = z.string().length(64).parse(req.body.token);
    const password = tipo === 'recuperacao' ? passwordSchema.parse(req.body.password) : null;
    await db.transaction(async (transaction) => {
      const record = await m.tokens_conta.findOne({
        where: {
          token_hash: hash(token),
          tipo,
          consumido_em: null,
          expira_em: { [Op.gt]: new Date() },
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!record) return fail(422, 'TOKEN', 'A ligação expirou ou já foi utilizada.');
      await record.update({ consumido_em: new Date() }, { transaction });
      await m.utilizadores.update(
        tipo === 'verificacao'
          ? { email_verificado: true }
          : { senha_hash: await bcrypt.hash(password!, 12) },
        { where: { id: record.utilizador_id }, transaction },
      );
      if (password)
        await m.sessoes.update(
          { revogado_em: new Date() },
          { where: { utilizador_id: record.utilizador_id }, transaction },
        );
    });
    payload(res, { ok: true });
  });
export const accountRouter = Router();
accountRouter.get('/', (req, res) => payload(res, publicUser(req.user)));
accountRouter.patch('/', async (req, res) => {
  const name = text(150).min(2).parse(req.body.nome);
  await req.user.update({ nome: encrypt(name) });
  payload(res, publicUser(req.user));
});
accountRouter.get('/sessoes', async (req, res) =>
  payload(
    res,
    await m.sessoes.findAll({
      where: { utilizador_id: req.user.id, revogado_em: null },
      attributes: ['id', 'criado_em', 'expira_em'],
    }),
  ),
);
accountRouter.delete('/sessoes/:id', async (req, res) => {
  await m.sessoes.update(
    { revogado_em: new Date() },
    { where: { id: req.params.id, utilizador_id: req.user.id } },
  );
  payload(res, { ok: true });
});
accountRouter.post('/palavra-passe', async (req, res) => {
  const data = z.object({ actual: z.string(), nova: passwordSchema }).parse(req.body);
  if (!(await bcrypt.compare(data.actual, req.user.senha_hash)))
    return fail(422, 'PASSWORD', 'A palavra-passe actual está incorrecta.');
  await req.user.update({ senha_hash: await bcrypt.hash(data.nova, 12) });
  await m.sessoes.update({ revogado_em: new Date() }, { where: { utilizador_id: req.user.id } });
  payload(res, { ok: true });
});
