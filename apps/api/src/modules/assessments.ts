import { Router } from 'express';
import { z } from 'zod';
import { Op } from 'sequelize';
import { db, models as m } from '../database/models';
import { config, realAnalysisEnabled } from '../config/index';
import { encrypt, decrypt } from '../security/crypto';
import { payload, fail, paginate, audit } from './http';
import {
  access,
  childIds,
  requireConsent,
  getAssessment,
  assessmentView,
  resultView,
} from './access';
import { activeProtocol, questions, consistencyErrors } from '../integrations/protocol';
import { ageMonths, uuid, draftSchema, reviewSchema } from '../../../../packages/contracts/src';
import { validateAnswers, scoreAnswers } from '../../../../packages/assessment-config/src';
import { professional } from './auth';
export const assessmentRouter = Router();
assessmentRouter.get('/', async (req, res) => {
  const where: any = { crianca_id: { [Op.in]: await childIds(req.user.id) } };
  if (req.query.crianca_id)
    where.crianca_id = {
      [Op.in]: (await childIds(req.user.id)).filter((id) => id === req.query.crianca_id),
    };
  if (req.query.estado && req.query.estado !== 'todos') where.estado = req.query.estado;
  const list = await m.avaliacoes.findAll({ where, order: [['data', 'DESC']] });
  const paged = paginate(list, Number(req.query.page), Number(req.query.pageSize));
  res.json({ ...paged, data: await Promise.all(paged.data.map(assessmentView)) });
});
assessmentRouter.post('/', async (req, res) => {
  const id = uuid.parse(req.body.crianca_id);
  await access(req.user.id, id);
  await requireConsent(id);
  if (req.user.estado !== 'activo') return fail(403, 'VERIFY_ROLE', 'A conta aguarda verificação.');
  const c = await m.criancas.findByPk(id);
  const data = decrypt(c!.dados);
  const age = ageMonths(data.data_nascimento);
  if (age < 60 || age >= 132)
    return fail(422, 'AGE', 'As novas avaliações destinam-se a crianças dos 5 aos 10 anos.');
  const a = await m.avaliacoes.create({
    crianca_id: id,
    avaliador_id: req.user.id,
    respostas: encrypt({}),
    observacoes: encrypt(''),
    pontuacoes: scoreAnswers({}, questions),
    contexto_snapshot: encrypt(data),
    idade_meses: age,
    versao_questionario: activeProtocol.version,
    versao_regras: activeProtocol.version,
  });
  await audit(req.user.id, 'avaliacao.criada', a.id);
  payload(res, await assessmentView(a), 201);
});
assessmentRouter.get('/:id', async (req, res) =>
  payload(res, await assessmentView(await getAssessment(String(req.params.id), req.user.id))),
);
assessmentRouter.patch('/:id', async (req, res) => {
  const a = await getAssessment(String(req.params.id), req.user.id);
  if (a.avaliador_id !== req.user.id)
    return fail(403, 'AUTHOR', 'Apenas o autor pode editar o rascunho.');
  if (a.estado !== 'rascunho')
    return fail(
      409,
      'IMMUTABLE',
      'A avaliação já foi submetida. Inicie uma nova avaliação para corrigir os dados.',
    );
  const data = draftSchema.parse(req.body);
  if (a.revisao !== data.revisao)
    return fail(
      409,
      'REVISION',
      'O rascunho foi alterado noutra janela. Reabra a avaliação antes de continuar.',
    );
  if (a.versao_questionario !== activeProtocol.version)
    return fail(409, 'VERSION', 'O questionário mudou. Inicie uma nova avaliação.');
  for (const key of Object.keys(data.respostas))
    if (!questions.some((q) => q.id === key))
      return fail(422, 'QUESTION', 'Foi recebida uma pergunta desconhecida.');
  const original = decrypt(a.respostas);
  for (const q of questions.filter((q) => q.professionalOnly)) {
    if (
      data.respostas[q.id] !== original[q.id] &&
      (req.user.perfil !== 'profissional' || req.user.estado !== 'activo')
    )
      return fail(403, 'CLINICAL_ROLE', 'A apreciação clínica exige um profissional verificado.');
  }
  const [changed] = await m.avaliacoes.update(
    {
      respostas: encrypt(data.respostas),
      observacoes: encrypt(data.observacoes),
      pontuacoes: scoreAnswers(data.respostas, questions),
      revisao: data.revisao + 1,
    },
    { where: { id: a.id, revisao: data.revisao, estado: 'rascunho' } },
  );
  if (!changed)
    return fail(
      409,
      'REVISION',
      'O rascunho foi alterado noutra janela. Reabra a avaliação antes de continuar.',
    );
  payload(res, await assessmentView(await m.avaliacoes.findByPk(a.id)));
});
assessmentRouter.post('/:id/validar', async (req, res) => {
  const a = await getAssessment(String(req.params.id), req.user.id);
  payload(res, {
    errors: [
      ...validateAnswers(decrypt(a.respostas), questions),
      ...consistencyErrors(decrypt(a.respostas)),
    ],
    protocol: activeProtocol.status,
  });
});
assessmentRouter.post('/:id/analisar', async (req, res) => {
  const a = await getAssessment(String(req.params.id), req.user.id);
  if (a.avaliador_id !== req.user.id)
    return fail(403, 'AUTHOR', 'Apenas o autor pode submeter esta avaliação.');
  await requireConsent(a.crianca_id);
  if (
    realAnalysisEnabled() &&
    (activeProtocol.status === 'demonstracao' ||
      (config.production && activeProtocol.status !== 'revisto'))
  )
    return fail(
      422,
      'PROTOCOL',
      'O questionário aguarda revisão. A análise real ainda não está disponível.',
    );
  const errors = [
    ...validateAnswers(decrypt(a.respostas), questions),
    ...consistencyErrors(decrypt(a.respostas)),
  ];
  if (errors.length)
    return fail(422, 'INCOMPLETE', 'Complete as informações obrigatórias antes de analisar.');
  if (a.versao_questionario !== activeProtocol.version)
    return fail(409, 'VERSION', 'A versão do questionário mudou.');
  z.string().min(8).max(150).parse(req.headers['idempotency-key']);
  let job: any;
  await db.transaction(async (transaction) => {
    const locked = await m.avaliacoes.findByPk(a.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    job = await m.trabalhos.findOne({ where: { tipo: 'analise', recurso_id: a.id }, transaction });
    if (job && ['pendente', 'a_processar', 'concluido'].includes(job.estado)) return;
    if (
      [
        ...validateAnswers(decrypt(locked!.respostas), questions),
        ...consistencyErrors(decrypt(locked!.respostas)),
      ].length
    )
      return fail(422, 'INCOMPLETE', 'Complete as informações obrigatórias antes de analisar.');
    if (locked!.estado === 'concluida')
      return fail(409, 'COMPLETE', 'A avaliação já está concluída.');
    if (job) {
      await job.update({ estado: 'pendente', erro: null, lease_ate: null }, { transaction });
    } else {
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      const count = await m.trabalhos.count({
        where: { tipo: 'analise', utilizador_id: req.user.id, criado_em: { [Op.gte]: today } },
        transaction,
      });
      if (count >= 50) return fail(429, 'BUDGET', 'Foi atingido o limite diário de análises.');
      job = await m.trabalhos.create(
        { tipo: 'analise', recurso_id: a.id, utilizador_id: req.user.id, chave: `analise:${a.id}` },
        { transaction },
      );
    }
    await locked!.update({ estado: 'em_fila', erro: null }, { transaction });
  });
  await audit(req.user.id, 'analise.solicitada', a.id);
  payload(res, { id: job.id, estado: job.estado }, 202);
});
assessmentRouter.get('/:id/resultado', async (req, res) => {
  const a = await getAssessment(String(req.params.id), req.user.id);
  const r = await m.resultados.findOne({ where: { avaliacao_id: a.id } });
  if (!r) return fail(404, 'NOT_FOUND', 'Resultado ainda não disponível.');
  payload(res, resultView(r));
});
export const resultRouter = Router();
resultRouter.get('/:id/revisoes', async (req, res) => {
  const r = await m.resultados.findByPk(String(req.params.id));
  if (!r) return fail(404, 'NOT_FOUND', 'Resultado não encontrado.');
  await getAssessment(r.avaliacao_id, req.user.id);
  const reviews = await m.revisoes_profissionais.findAll({
    where: { resultado_id: r.id },
    order: [['criado_em', 'DESC']],
  });
  payload(
    res,
    await Promise.all(
      reviews.map(async (x) => ({
        id: x.id,
        concordancia: x.concordancia,
        criado_em: x.criado_em,
        ...decrypt(x.dados),
        profissional: decrypt((await m.utilizadores.findByPk(x.profissional_id))!.nome),
      })),
    ),
  );
});
resultRouter.post('/:id/revisoes', professional, async (req, res) => {
  const r = await m.resultados.findByPk(String(req.params.id));
  if (!r) return fail(404, 'NOT_FOUND', 'Resultado não encontrado.');
  await getAssessment(r.avaliacao_id, req.user.id);
  const data = reviewSchema.parse(req.body);
  await db.transaction(async (transaction) => {
    await m.revisoes_profissionais.create(
      {
        resultado_id: r.id,
        profissional_id: req.user.id,
        concordancia: data.concordancia,
        dados: encrypt(data),
      },
      { transaction },
    );
    await r.update({ concordancia_profissional: data.concordancia }, { transaction });
  });
  await audit(req.user.id, 'resultado.revisto', r.id);
  payload(res, { ok: true }, 201);
});
