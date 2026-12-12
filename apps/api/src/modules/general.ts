import { Router } from 'express';
import { Op } from 'sequelize';
import { z } from 'zod';
import { db, models as m } from '../database/models';
import { access, childIds, assessmentView } from './access';
import { payload, paginate, fail, audit } from './http';
import { decrypt, encrypt } from '../security/crypto';
import { ageMonths, text } from '../../../../packages/contracts/src';
import { admin, publicUser } from './auth';
import { config, emailEnabled, realAnalysisEnabled } from '../config/index';
import { activeProtocol } from '../integrations/protocol';
export const generalRouter = Router();
generalRouter.get('/questionarios/activo', (_req, res) => payload(res, activeProtocol));
generalRouter.get('/painel', async (req, res) => {
  const ids = await childIds(req.user.id);
  const children = await m.criancas.findAll({ where: { id: { [Op.in]: ids } } });
  const all = await m.avaliacoes.findAll({
    where: { crianca_id: { [Op.in]: ids } },
    order: [['data', 'DESC']],
  });
  const results = await m.resultados.findAll({
    where: { avaliacao_id: { [Op.in]: all.map((a) => a.id) } },
  });
  const months: Array<{ label: string; total: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - i);
    months.push({
      label: d.toLocaleDateString('pt-AO', { month: 'short', timeZone: 'UTC' }),
      total: all.filter(
        (a) =>
          new Date(a.data).getUTCMonth() === d.getUTCMonth() &&
          new Date(a.data).getUTCFullYear() === d.getUTCFullYear(),
      ).length,
    });
  }
  payload(res, {
    criancas: ids.length,
    concluidas: all.filter((a) => a.estado === 'concluida').length,
    rascunhos: all.filter((a) => a.estado === 'rascunho').length,
    revisoes_pendentes: results.filter((r) => r.concordancia_profissional === null).length,
    recentes: await Promise.all(all.slice(0, 5).map(assessmentView)),
    actividade: months,
    distribuicao: ['sem_indicios', 'leve', 'moderado', 'severo', 'inconclusivo'].map((c) => ({
      classificacao: c,
      total: results.filter((r) => r.classificacao === c).length,
    })),
    faixas: [
      { label: '5–6 anos', min: 60, max: 84 },
      { label: '7–8 anos', min: 84, max: 108 },
      { label: '9–10 anos', min: 108, max: 132 },
    ].map((g) => ({
      label: g.label,
      total: children.filter((c) => {
        const n = ageMonths(decrypt(c.dados).data_nascimento);
        return n >= g.min && n < g.max;
      }).length,
    })),
  });
});
generalRouter.get('/criancas/:id/evolucao', async (req, res) => {
  await access(req.user.id, String(req.params.id));
  const list = await m.avaliacoes.findAll({
    where: { crianca_id: req.params.id, estado: 'concluida' },
    order: [['data', 'ASC']],
  });
  payload(res, await Promise.all(list.map(assessmentView)));
});
generalRouter.get('/trabalhos/:id', async (req, res) => {
  const job = await m.trabalhos.findByPk(String(req.params.id));
  if (!job || job.utilizador_id !== req.user.id)
    return fail(404, 'NOT_FOUND', 'Trabalho não encontrado.');
  const resource =
    job.tipo === 'pdf'
      ? await m.relatorios.findByPk(job.recurso_id)
      : await m.avaliacoes.findByPk(job.recurso_id);
  if (!resource) return fail(404, 'NOT_FOUND', 'Recurso não encontrado.');
  await access(req.user.id, resource.crianca_id, job.tipo === 'pdf' ? 'exportar' : undefined);
  payload(res, { id: job.id, estado: job.estado, erro: job.erro, recurso_id: job.recurso_id });
});
generalRouter.post('/feedback', async (req, res) => {
  const data = z
    .object({ categoria: z.enum(['sugestao', 'erro', 'privacidade']), mensagem: text().min(5) })
    .strict()
    .parse(req.body);
  const f = await m.feedback.create({
    utilizador_id: req.user.id,
    categoria: data.categoria,
    mensagem: encrypt(data.mensagem),
  });
  payload(res, { id: f.id }, 201);
});
generalRouter.post('/pedidos-dados', async (req, res) => {
  const data = z
    .object({
      tipo: z.enum(['acesso', 'rectificacao', 'oposicao', 'eliminacao']),
      mensagem: text().min(5),
    })
    .strict()
    .parse(req.body);
  const r = await m.pedidos_dados.create({
    utilizador_id: req.user.id,
    tipo: data.tipo,
    mensagem: encrypt(data.mensagem),
    resposta: encrypt(''),
  });
  await audit(req.user.id, 'dados.pedido', r.id);
  payload(res, { id: r.id }, 201);
});
generalRouter.get('/pedidos-dados', async (req, res) =>
  payload(
    res,
    (
      await m.pedidos_dados.findAll({
        where: { utilizador_id: req.user.id },
        order: [['criado_em', 'DESC']],
      })
    ).map((r) => ({
      ...r.get({ plain: true }),
      mensagem: decrypt(r.mensagem),
      resposta: decrypt(r.resposta),
    })),
  ),
);
export const adminRouter = Router();
adminRouter.use(admin);
adminRouter.get('/utilizadores', async (req, res) =>
  res.json(
    paginate(
      (await m.utilizadores.findAll({ order: [['criado_em', 'DESC']] })).map(publicUser),
      Number(req.query.page),
      Number(req.query.pageSize),
    ),
  ),
);
adminRouter.patch('/utilizadores/:id', async (req, res) => {
  const data = z
    .object({ estado: z.enum(['activo', 'pendente', 'bloqueado']) })
    .strict()
    .parse(req.body);
  const u = await m.utilizadores.findByPk(String(req.params.id));
  if (!u) return fail(404, 'NOT_FOUND', 'Conta não encontrada.');
  if (u.id === req.user.id) return fail(409, 'SELF', 'Não pode bloquear a própria conta.');
  await db.transaction(async (transaction) => {
    await u.update(data, { transaction });
    if (data.estado !== 'activo')
      await m.sessoes.update(
        { revogado_em: new Date() },
        { where: { utilizador_id: u.id }, transaction },
      );
  });
  await audit(req.user.id, `conta.${data.estado}`, u.id);
  payload(res, publicUser(u));
});
adminRouter.get('/logs', async (req, res) => {
  const { count, rows } = await m.logs.findAndCountAll({
    order: [['data_hora', 'DESC']],
    limit: 50,
    offset: Math.max(0, (Number(req.query.page) || 1) - 1) * 50,
  });
  payload(res, rows, 200, { total: count, page: Number(req.query.page) || 1, pageSize: 50 });
});
adminRouter.get('/configuracao', (_req, res) =>
  payload(res, {
    modo: config.demo ? 'Demonstração' : 'Operacional',
    questionario: activeProtocol.version,
    protocolo: activeProtocol.status,
    fornecedor: config.AI_PROVIDER,
    openai_configurado: !!(config.OPENAI_API_KEY && config.OPENAI_MODEL),
    claude_configurado: !!(config.ANTHROPIC_API_KEY && config.ANTHROPIC_MODEL),
    email_activado: emailEnabled,
    email_configurado: !!config.SMTP_URL,
    openrouter_configurado: !!config.OPENROUTER_API_KEY,
    modelo_openrouter: config.OPENROUTER_MODEL,
    analise_real: realAnalysisEnabled(),
  }),
);
adminRouter.get('/pedidos-dados', async (_req, res) =>
  payload(
    res,
    (await m.pedidos_dados.findAll({ order: [['criado_em', 'DESC']] })).map((r) => ({
      ...r.get({ plain: true }),
      mensagem: decrypt(r.mensagem),
      resposta: decrypt(r.resposta),
    })),
  ),
);
adminRouter.patch('/pedidos-dados/:id', async (req, res) => {
  const data = z
    .object({ estado: z.enum(['pendente', 'em_tratamento', 'concluido']), resposta: text().min(5) })
    .strict()
    .parse(req.body);
  const r = await m.pedidos_dados.findByPk(String(req.params.id));
  if (!r) return fail(404, 'NOT_FOUND', 'Pedido não encontrado.');
  await r.update({ ...data, resposta: encrypt(data.resposta) });
  await audit(req.user.id, 'dados.pedido_actualizado', r.id);
  payload(res, { ok: true });
});
adminRouter.get('/feedback', async (req, res) => {
  const list = await m.feedback.findAll({ order: [['criado_em', 'DESC']] });
  res.json(
    paginate(
      list.map((r) => ({ ...r.get({ plain: true }), mensagem: decrypt(r.mensagem) })),
      Number(req.query.page),
      Number(req.query.pageSize),
    ),
  );
});
adminRouter.patch('/feedback/:id', async (req, res) => {
  const estado = z.enum(['pendente', 'em_tratamento', 'concluido']).parse(req.body.estado);
  const feedback = await m.feedback.findByPk(String(req.params.id));
  if (!feedback) return fail(404, 'NOT_FOUND', 'Mensagem não encontrada.');
  await feedback.update({ estado });
  await audit(req.user.id, 'feedback.actualizado', feedback.id);
  payload(res, { ok: true });
});
