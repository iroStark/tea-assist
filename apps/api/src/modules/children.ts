import { Router } from 'express';
import { z } from 'zod';
import { Op } from 'sequelize';
import { randomUUID } from 'node:crypto';
import { db, models as m } from '../database/models';
import { encrypt, decrypt, hash, secret } from '../security/crypto';
import { fail, payload, paginate, audit } from './http';
import { access, childIds, childView } from './access';
import {
  childCreateSchema,
  childSchema,
  text,
  emailSchema,
} from '../../../../packages/contracts/src';
import { config, emailEnabled } from '../config/index';
import { sendMail } from '../integrations/mail';
export const childrenRouter = Router();
childrenRouter.get('/', async (req, res) => {
  const children = await m.criancas.findAll({
    where: { id: { [Op.in]: await childIds(req.user.id) } },
    order: [['criado_em', 'DESC']],
  });
  res.json(
    paginate(
      await Promise.all(children.map((c) => childView(c, req.user.id))),
      Number(req.query.page),
      Number(req.query.pageSize),
    ),
  );
});
childrenRouter.post('/pesquisa', async (req, res) => {
  const data = z
    .object({
      query: text(150).default(''),
      page: z.number().int().positive().default(1),
      pageSize: z.number().int().min(1).max(50).default(10),
      age: z.string().default('todos'),
      sort: z.enum(['recentes', 'nome']).default('recentes'),
      exportOnly: z.boolean().default(false),
    })
    .parse(req.body);
  const children = await m.criancas.findAll({
    where: { id: { [Op.in]: await childIds(req.user.id) } },
    order: [['criado_em', 'DESC']],
  });
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  let views = await Promise.all(children.map((c) => childView(c, req.user.id)));
  views = views.filter(
    (v) =>
      (!data.exportOnly || v.permissoes.exportar) &&
      norm(v.nome + ' ' + v.codigo).includes(norm(data.query)) &&
      (data.age === 'todos' ||
        (Math.floor(v.idade_meses / 12) >= Number(data.age.split('-')[0]) &&
          Math.floor(v.idade_meses / 12) <= Number(data.age.split('-')[1]))),
  );
  if (data.sort === 'nome') views.sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  res.json(paginate(views, data.page, data.pageSize));
});
childrenRouter.post('/', async (req, res) => {
  const data = childCreateSchema.parse(req.body);
  if (!req.user.email_verificado && !config.demo)
    return fail(403, 'VERIFY_EMAIL', 'Verifique o email antes de registar uma criança.');
  if (req.user.estado !== 'activo') return fail(403, 'VERIFY_ROLE', 'A conta aguarda verificação.');
  let child: any;
  await db.transaction(async (transaction) => {
    child = await m.criancas.create(
      {
        codigo: `TA-${randomUUID().slice(0, 8).toUpperCase()}`,
        dados: encrypt(
          childSchema.parse(
            Object.fromEntries(
              Object.entries(data).filter(
                ([k]) => !['representacao', 'representante', 'consentimento'].includes(k),
              ),
            ),
          ),
        ),
      },
      { transaction },
    );
    await m.responsaveis.create(
      {
        utilizador_id: req.user.id,
        crianca_id: child.id,
        tipo_relacao: req.user.perfil,
        gerir: true,
        exportar: true,
      },
      { transaction },
    );
    await m.consentimentos.create(
      {
        crianca_id: child.id,
        utilizador_id: req.user.id,
        dados: encrypt({ representante: data.representante, representacao: data.representacao }),
        versao: 'consentimento-1',
      },
      { transaction },
    );
  });
  await audit(req.user.id, 'crianca.criada', child.id);
  payload(res, await childView(child, req.user.id), 201);
});
childrenRouter.get('/:id', async (req, res) => {
  await access(req.user.id, String(req.params.id));
  const c = await m.criancas.findByPk(String(req.params.id));
  await audit(req.user.id, 'crianca.consultada', c!.id);
  payload(res, await childView(c, req.user.id));
});
childrenRouter.patch('/:id', async (req, res) => {
  await access(req.user.id, String(req.params.id), 'gerir');
  const data = childSchema.parse(req.body);
  const c = await m.criancas.findByPk(String(req.params.id));
  await c!.update({ dados: encrypt(data) });
  await audit(req.user.id, 'crianca.actualizada', c!.id);
  payload(res, await childView(c, req.user.id));
});
childrenRouter.get('/:id/responsaveis', async (req, res) => {
  await access(req.user.id, String(req.params.id), 'gerir');
  const links = await m.responsaveis.findAll({
    where: { crianca_id: req.params.id, activo: true },
  });
  payload(
    res,
    await Promise.all(
      links.map(async (l) => {
        const u = await m.utilizadores.findByPk(l.utilizador_id);
        return {
          id: l.id,
          utilizador_id: l.utilizador_id,
          nome: decrypt(u!.nome),
          perfil: u!.perfil,
          tipo_relacao: l.tipo_relacao,
          gerir: l.gerir,
          exportar: l.exportar,
        };
      }),
    ),
  );
});
childrenRouter.delete('/:id/responsaveis/:uid', async (req, res) => {
  await access(req.user.id, String(req.params.id), 'gerir');
  await db.transaction(async (transaction) => {
    const links = await m.responsaveis.findAll({
      where: { crianca_id: req.params.id, activo: true },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const link = links.find((l) => l.utilizador_id === req.params.uid);
    if (!link) return fail(404, 'NOT_FOUND', 'Vínculo não encontrado.');
    if (link.gerir && links.filter((l) => l.gerir).length <= 1)
      return fail(
        409,
        'LAST_MANAGER',
        'Mantenha pelo menos um responsável com permissão de gestão.',
      );
    await link.update({ activo: false }, { transaction });
  });
  await audit(req.user.id, 'acesso.revogado', String(req.params.id));
  payload(res, { ok: true });
});
childrenRouter.post('/:id/convites', async (req, res) => {
  if (!emailEnabled)
    return fail(503, 'EMAIL_DISABLED', 'Convites por email temporariamente desactivados.');
  await access(req.user.id, String(req.params.id), 'gerir');
  const data = z
    .object({ email: emailSchema, tipo_relacao: text(80).min(2), exportar: z.boolean() })
    .strict()
    .parse(req.body);
  const token = secret();
  await m.convites_acesso.create({
    ...data,
    crianca_id: req.params.id,
    autor_id: req.user.id,
    token_hash: hash(token),
    expira_em: new Date(Date.now() + 48 * 3600000),
  });
  await sendMail(
    data.email,
    'Convite de acesso TEA ASSIST',
    `${config.APP_ORIGIN}/convite#${token}`,
  );
  await audit(req.user.id, 'convite.criado', String(req.params.id));
  payload(res, { message: 'Convite preparado e enviado pelo canal configurado.' }, 201);
});
childrenRouter.get('/:id/consentimentos', async (req, res) => {
  await access(req.user.id, String(req.params.id));
  const list = await m.consentimentos.findAll({
    where: { crianca_id: req.params.id },
    order: [['aceite_em', 'DESC']],
  });
  payload(
    res,
    list.map((c) => ({ ...c.get({ plain: true }), dados: decrypt(c.dados) })),
  );
});
childrenRouter.post('/:id/consentimentos', async (req, res) => {
  await access(req.user.id, String(req.params.id), 'gerir');
  const data = z
    .object({
      representante: text(150).min(2),
      representacao: text(300).min(5),
      aceite: z.literal(true),
    })
    .strict()
    .parse(req.body);
  const c = await m.consentimentos.create({
    crianca_id: req.params.id,
    utilizador_id: req.user.id,
    dados: encrypt(data),
    versao: 'consentimento-1',
  });
  await audit(req.user.id, 'consentimento.registado', String(req.params.id));
  payload(res, { id: c.id }, 201);
});
export const consentRouter = Router();
consentRouter.post('/:id/revogar', async (req, res) => {
  const c = await m.consentimentos.findByPk(String(req.params.id));
  if (!c) return fail(404, 'NOT_FOUND', 'Consentimento não encontrado.');
  await access(req.user.id, c.crianca_id, 'gerir');
  await c.update({ revogado_em: new Date() });
  await audit(req.user.id, 'consentimento.revogado', c.crianca_id);
  payload(res, { ok: true });
});
export const inviteRouter = Router();
inviteRouter.post('/aceitar', async (req, res) => {
  if (!emailEnabled)
    return fail(503, 'EMAIL_DISABLED', 'Convites por email temporariamente desactivados.');
  const token = z.string().length(64).parse(req.body.token);
  await db.transaction(async (transaction) => {
    const invite = await m.convites_acesso.findOne({
      where: {
        token_hash: hash(token),
        email: req.user.email,
        aceite_em: null,
        revogado_em: null,
        expira_em: { [Op.gt]: new Date() },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!invite)
      return fail(422, 'INVITE', 'Convite inválido, expirado ou destinado a outra conta.');
    if (!req.user.email_verificado && !config.demo)
      return fail(403, 'VERIFY_EMAIL', 'Verifique o email antes de aceitar um convite.');
    const author = await m.responsaveis.findOne({
      where: {
        utilizador_id: invite.autor_id,
        crianca_id: invite.crianca_id,
        activo: true,
        gerir: true,
      },
      transaction,
    });
    if (!author) return fail(422, 'INVITE', 'O autor já não pode conceder este acesso.');
    const existing = await m.responsaveis.findOne({
      where: { utilizador_id: req.user.id, crianca_id: invite.crianca_id },
      transaction,
    });
    if (existing) {
      if (!existing.activo)
        await existing.update(
          {
            activo: true,
            gerir: false,
            exportar: invite.exportar,
            tipo_relacao: invite.tipo_relacao,
          },
          { transaction },
        );
    } else
      await m.responsaveis.create(
        {
          utilizador_id: req.user.id,
          crianca_id: invite.crianca_id,
          tipo_relacao: invite.tipo_relacao,
          gerir: false,
          exportar: invite.exportar,
          activo: true,
        },
        { transaction },
      );
    await invite.update({ aceite_em: new Date() }, { transaction });
  });
  payload(res, { ok: true });
});
