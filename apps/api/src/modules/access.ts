import { models as m } from '../database/models';
import { decrypt } from '../security/crypto';
import { fail } from './http';
import { ageMonths } from '../../../../packages/contracts/src';
export async function access(userId: string, childId: string, permission?: 'gerir' | 'exportar') {
  const link = await m.responsaveis.findOne({
    where: { utilizador_id: userId, crianca_id: childId, activo: true },
  });
  if (!link) return fail(404, 'NOT_FOUND', 'Registo não encontrado.');
  if (permission && !link[permission])
    return fail(403, 'PERMISSION', 'Não tem permissão para esta acção.');
  return link;
}
export async function childIds(userId: string) {
  return (await m.responsaveis.findAll({ where: { utilizador_id: userId, activo: true } })).map(
    (r) => r.crianca_id as string,
  );
}
export async function consent(childId: string) {
  return m.consentimentos.findOne({
    where: { crianca_id: childId, revogado_em: null },
    order: [['aceite_em', 'DESC']],
  });
}
export async function requireConsent(childId: string) {
  if (!(await consent(childId)))
    return fail(422, 'CONSENT', 'Registe um consentimento válido antes de continuar.');
}
export async function childView(child: any, userId: string) {
  const link = await access(userId, child.id);
  const data = decrypt(child.dados);
  const evaluations = await m.avaliacoes.findAll({
    where: { crianca_id: child.id },
    attributes: ['data'],
    order: [['data', 'DESC']],
  });
  return {
    ...data,
    id: child.id,
    codigo: child.codigo,
    idade_meses: ageMonths(data.data_nascimento),
    permissoes: { gerir: link.gerir, exportar: link.exportar },
    consentimento_activo: !!(await consent(child.id)),
    avaliacoes_total: evaluations.length,
    ultima_avaliacao: evaluations[0]?.data,
  };
}
export function resultView(r: any) {
  return {
    ...decrypt(r.dados),
    id: r.id,
    demo: r.demo,
    modelo_ia: r.modelo_ia,
    versao_prompt: r.versao_prompt,
    fornecedor: r.fornecedor,
    concordancia_profissional: r.concordancia_profissional,
  };
}
export async function assessmentView(a: any) {
  const child = await m.criancas.findByPk(a.crianca_id);
  const evaluator = await m.utilizadores.findByPk(a.avaliador_id);
  const result = await m.resultados.findOne({ where: { avaliacao_id: a.id } });
  return {
    ...a.get({ plain: true }),
    respostas: decrypt(a.respostas),
    observacoes: decrypt(a.observacoes),
    contexto_snapshot: undefined,
    crianca_nome: child ? decrypt(child.dados).nome : '',
    codigo: child?.codigo,
    avaliador_nome: evaluator ? decrypt(evaluator.nome) : '',
    resultado: result ? resultView(result) : undefined,
  };
}
export async function getAssessment(id: string, userId: string) {
  const a = await m.avaliacoes.findByPk(id);
  if (!a) return fail(404, 'NOT_FOUND', 'Avaliação não encontrada.');
  await access(userId, a.crianca_id);
  return a;
}
