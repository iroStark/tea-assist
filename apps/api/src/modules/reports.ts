import { Router } from 'express';
import { Op } from 'sequelize';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { db, models as m } from '../database/models';
import { access, childIds, assessmentView, requireConsent } from './access';
import { decrypt, encrypt } from '../security/crypto';
import { reportSchema } from '../../../../packages/contracts/src';
import { payload, paginate, fail, audit } from './http';
export const reportRouter = Router();
reportRouter.get('/', async (req, res) => {
  const ids = (
    await m.responsaveis.findAll({
      where: { utilizador_id: req.user.id, activo: true, exportar: true },
    })
  ).map((x) => x.crianca_id);
  const list = await m.relatorios.findAll({
    where: { crianca_id: { [Op.in]: ids } },
    attributes: ['id', 'crianca_id', 'finalidade', 'estado', 'data_emissao', 'erro'],
    order: [['data_emissao', 'DESC']],
  });
  res.json(
    paginate(
      await Promise.all(
        list.map(async (r) => ({
          ...r.get({ plain: true }),
          crianca_nome: decrypt((await m.criancas.findByPk(r.crianca_id))!.dados).nome,
        })),
      ),
      Number(req.query.page),
      Number(req.query.pageSize),
    ),
  );
});
reportRouter.post('/', async (req, res) => {
  const data = reportSchema.parse(req.body);
  await access(req.user.id, data.crianca_id, 'exportar');
  await requireConsent(data.crianca_id);
  const ids = [...new Set(data.avaliacao_ids)];
  const list = await m.avaliacoes.findAll({
    where: { id: { [Op.in]: ids }, crianca_id: data.crianca_id, estado: 'concluida' },
    order: [['data', 'ASC']],
  });
  if (list.length !== ids.length)
    return fail(422, 'REPORT_SELECTION', 'Seleccione avaliações concluídas da mesma criança.');
  const child = await m.criancas.findByPk(data.crianca_id);
  const id = randomUUID();
  const views = await Promise.all(list.map(assessmentView));
  const assessments = [];
  for (const a of views) {
    if (!a.resultado) return fail(422, 'RESULT', 'Resultado em falta.');
    const reviews = await m.revisoes_profissionais.findAll({
      where: { resultado_id: a.resultado.id },
      order: [['criado_em', 'DESC']],
    });
    assessments.push({
      data: a.data,
      versao_questionario: a.versao_questionario,
      versao_regras: a.versao_regras,
      pontuacoes: a.pontuacoes,
      resultado: a.resultado,
      revisoes: await Promise.all(
        reviews.map(async (r) => ({
          concordancia: r.concordancia,
          ...decrypt(r.dados),
          data: r.criado_em,
          profissional: decrypt((await m.utilizadores.findByPk(r.profissional_id))!.nome),
        })),
      ),
    });
  }
  const snapshot = {
    id,
    data: new Date().toISOString(),
    finalidade: data.finalidade,
    crianca: { nome: decrypt(child!.dados).nome, codigo: child!.codigo },
    autor: decrypt(req.user.nome),
    demo: views.some((v) => v.resultado?.demo),
    avaliacoes: assessments,
  };
  await db.transaction(async (transaction) => {
    await m.relatorios.create(
      {
        id,
        crianca_id: data.crianca_id,
        emitido_por: req.user.id,
        finalidade: data.finalidade,
        snapshot: encrypt(snapshot),
      },
      { transaction },
    );
    for (const a of list)
      await m.relatorio_avaliacoes.create(
        { relatorio_id: id, avaliacao_id: a.id },
        { transaction },
      );
    await m.trabalhos.create(
      { tipo: 'pdf', recurso_id: id, utilizador_id: req.user.id, chave: `pdf:${id}` },
      { transaction },
    );
  });
  await audit(req.user.id, 'relatorio.solicitado', id);
  payload(res, { id, estado: 'em_fila' }, 202);
});
reportRouter.get('/:id/pdf', async (req, res) => {
  const r = await m.relatorios.findByPk(String(req.params.id));
  if (!r) return fail(404, 'NOT_FOUND', 'Relatório não encontrado.');
  await access(req.user.id, r.crianca_id, 'exportar');
  await requireConsent(r.crianca_id);
  if (r.estado !== 'concluida' || !r.ficheiro_pdf)
    return fail(409, 'PENDING', 'O relatório ainda não está disponível.');
  const base64 = decrypt<string>(JSON.parse(await readFile(r.ficheiro_pdf, 'utf8')));
  await audit(req.user.id, 'relatorio.descarregado', r.id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="TEA-ASSIST-${r.id.slice(0, 8)}.pdf"`);
  res.send(Buffer.from(base64, 'base64'));
});
reportRouter.get('/:id', async (req, res) => {
  const r = await m.relatorios.findByPk(String(req.params.id));
  if (!r) return fail(404, 'NOT_FOUND', 'Relatório não encontrado.');
  await access(req.user.id, r.crianca_id, 'exportar');
  payload(res, { id: r.id, estado: r.estado, data_emissao: r.data_emissao, erro: r.erro });
});
