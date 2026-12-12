import { Op } from 'sequelize';
import { db, models as m } from '../database/models';
import { access, requireConsent } from '../modules/access';
import { decrypt, encrypt } from '../security/crypto';
import { analyse } from '../integrations/ai';
import { generatePDF } from '../integrations/pdf';
import { audit, fail } from '../modules/http';
import { config } from '../config/index';
export async function runOne() {
  let job: any;
  await db.transaction(async (transaction) => {
    job = await m.trabalhos.findOne({
      where: {
        [Op.or]: [
          { estado: 'pendente' },
          { estado: 'a_processar', lease_ate: { [Op.lt]: new Date() } },
        ],
      },
      order: [['criado_em', 'ASC']],
      transaction,
      lock: transaction.LOCK.UPDATE,
      skipLocked: true,
    });
    if (job)
      await job.update(
        { estado: 'a_processar', lease_ate: new Date(Date.now() + 240000) },
        { transaction },
      );
  });
  if (!job) return false;
  try {
    const user = await m.utilizadores.findByPk(job.utilizador_id);
    if (!user || user.estado !== 'activo')
      return fail(403, 'ACCESS', 'A conta deixou de ter acesso.');
    if (job.tipo === 'analise') {
      const a = await m.avaliacoes.findByPk(job.recurso_id);
      if (!a) throw new Error('Avaliação inexistente');
      await access(job.utilizador_id, a.crianca_id);
      await requireConsent(a.crianca_id);
      if (!(await m.resultados.findOne({ where: { avaliacao_id: a.id } }))) {
        await a.update({ estado: 'em_analise' });
        const output = await analyse(a, async () => {
          await job.reload();
          if (job.tentativas >= 3)
            return fail(429, 'BUDGET', 'O limite de tentativas desta análise foi atingido.');
          await job.increment('tentativas');
        });
        await access(job.utilizador_id, a.crianca_id);
        await requireConsent(a.crianca_id);
        await db.transaction(async (transaction) => {
          await m.resultados.create(
            {
              avaliacao_id: a.id,
              classificacao: output.result.classificacao,
              confianca: output.result.confianca,
              dados: encrypt({
                ...output.result,
                ...('observationSummary' in output
                  ? { resumo_observacoes: output.observationSummary }
                  : {}),
                ...('ruleSummary' in output ? { resumo_regras: output.ruleSummary } : {}),
              }),
              modelo_ia: output.model,
              fornecedor: output.provider,
              versao_prompt: 'exploratorio-v3',
              demo: output.provider === 'demonstracao',
            },
            { transaction },
          );
          await a.update({ estado: 'concluida', erro: null }, { transaction });
        });
      } else await a.update({ estado: 'concluida' });
    } else if (job.tipo === 'pdf') {
      const r = await m.relatorios.findByPk(job.recurso_id);
      await access(job.utilizador_id, r!.crianca_id, 'exportar');
      await requireConsent(r!.crianca_id);
      const out = await generatePDF(decrypt(r!.snapshot), r!.id);
      await access(job.utilizador_id, r!.crianca_id, 'exportar');
      await r!.update({ estado: 'concluida', ficheiro_pdf: out.path, checksum: out.checksum });
    }
    await job.update({ estado: 'concluido', lease_ate: null, erro: null });
    await audit(job.utilizador_id, `${job.tipo}.concluido`, job.recurso_id);
  } catch (e: any) {
    const message =
      e.code === 'BUDGET'
        ? e.message
        : 'Não foi possível concluir. Verifique o acesso, o consentimento e a configuração do serviço.';
    await job.update({ estado: 'falhou', erro: message, lease_ate: null });
    if (job.tipo === 'analise')
      await m.avaliacoes.update(
        { estado: 'falhou', erro: message },
        { where: { id: job.recurso_id, estado: { [Op.ne]: 'concluida' } } },
      );
    if (job.tipo === 'pdf')
      await m.relatorios.update(
        { estado: 'falhou', erro: message },
        { where: { id: job.recurso_id } },
      );
    console.error(JSON.stringify({ job: job.id, error: e.name, code: e.code ?? 'JOB_FAILED' }));
  }
  return true;
}
