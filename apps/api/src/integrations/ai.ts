import { randomUUID } from 'node:crypto';
import { Op } from 'sequelize';
import { callOpenRouter, RESEARCH_PROMPT } from './openrouter';
import {
  summariseObservations,
  validateExploratory,
} from '../../../../packages/assessment-config/src/exploratory';
import {
  evaluateReferencedRules,
  validateRuleOutput,
} from '../../../../packages/assessment-config/src/referenced';
import { config, realAnalysisEnabled } from '../config/index';
import { models as m } from '../database/models';
import { decrypt, scrub } from '../security/crypto';
import { resultSchema, ageLabel, type ResultData } from '../../../../packages/contracts/src';
import { activeProtocol, compatibleEvidence, compatibleSupport } from './protocol';
import { fail } from '../modules/http';
export function demoResult(classificacao: ResultData['classificacao'] = 'leve'): ResultData {
  return {
    classificacao,
    confianca: 'baixa',
    justificacao: {
      A: 'Exemplo fictício de justificação do domínio de comunicação e interacção social. Não constitui interpretação das respostas.',
      B: 'Exemplo fictício sobre comportamentos repetitivos e sensoriais, apresentado apenas para demonstrar a organização do resultado.',
      C: 'Exemplo fictício de apresentação da história do desenvolvimento.',
      D: 'Exemplo fictício de descrição do impacto funcional e necessidade de apoio.',
    },
    prognostico:
      'Conteúdo de demonstração. Esta secção apresentará a análise individual contextualizada após a revisão do protocolo e a configuração da IA. Nenhum prognóstico clínico foi calculado.',
    recomendacoes_clinicas: [
      'Exemplo de apresentação de um encaminhamento para avaliação presencial.',
    ],
    recomendacoes_escolares: ['Exemplo de apresentação de orientações para o contexto escolar.'],
    orientacoes_familia: ['Exemplo de apresentação de orientações para a família.'],
    aviso:
      'DEMONSTRAÇÃO — Resultado fictício, sem interpretação clínica das respostas. Não é um diagnóstico definitivo. A avaliação presencial por profissional especializado é indispensável.',
  };
}
export async function prepareInput(a: any) {
  const child = await m.criancas.findByPk(a.crianca_id);
  const context = decrypt(a.contexto_snapshot);
  const current = decrypt(child!.dados);
  const links = await m.responsaveis.findAll({ where: { crianca_id: a.crianca_id } });
  const users = await m.utilizadores.findAll({
    where: { id: { [Op.in]: links.map((l) => l.utilizador_id) } },
  });
  const names = [
    context.nome,
    current.nome,
    context.escola,
    current.escola,
    ...users.map((u) => decrypt<string>(u.nome)),
  ].filter(Boolean);
  const prior = await m.avaliacoes.findAll({
    where: {
      crianca_id: a.crianca_id,
      estado: 'concluida',
      id: { [Op.ne]: a.id },
      versao_questionario: a.versao_questionario,
    },
    order: [['data', 'DESC']],
    limit: 3,
  });
  const previous = [];
  for (const p of prior) {
    const r = await m.resultados.findOne({ where: { avaliacao_id: p.id, demo: false } });
    if (r) {
      const past = decrypt(r.dados);
      previous.push({
        data: p.data,
        respostas: Object.fromEntries(
          Object.entries(decrypt(p.respostas)).map(([k, v]) => [
            k,
            typeof v === 'string' ? scrub(v, names) : v,
          ]),
        ),
        observacoes: scrub(decrypt(p.observacoes), names),
        pontuacoes: p.pontuacoes,
        classificacao: r.classificacao,
        sintese: scrub(past.analise_exploratoria?.sintese ?? '', names),
      });
    }
  }
  const evaluator = await m.utilizadores.findByPk(a.avaliador_id);
  const answers = decrypt(a.respostas);
  const decision = evaluateReferencedRules(
    answers,
    evaluator?.perfil === 'profissional' && evaluator?.estado === 'activo',
  );
  const cleanAnswers = Object.fromEntries(
    Object.entries(answers).map(([k, v]) => [k, typeof v === 'string' ? scrub(v, names) : v]),
  );
  const input = {
    codigo: randomUUID(),
    idade_meses: a.idade_meses,
    idade_texto: ageLabel(a.idade_meses),
    sexo: context.sexo,
    situacao_escolar: scrub(context.classe, names),
    contexto_familiar: scrub(context.contexto_familiar, names),
    historial_clinico: scrub(context.historial_clinico, names),
    respostas: cleanAnswers,
    decisao_regra: decision,
    perfil_avaliador: evaluator?.perfil,
    resumo_observacoes: summariseObservations(cleanAnswers, activeProtocol.questions),
    observacoes: scrub(decrypt(a.observacoes), names),
    pontuacoes: a.pontuacoes,
    anteriores: previous,
    questionario: activeProtocol,
  };
  return input;
}
async function call(provider: 'openai' | 'anthropic', input: unknown) {
  const openai = provider === 'openai';
  const key = openai ? config.OPENAI_API_KEY : config.ANTHROPIC_API_KEY;
  const model = openai ? config.OPENAI_MODEL : config.ANTHROPIC_MODEL;
  if (!key || !model) return fail(503, 'AI_CONFIG', 'Fornecedor de IA não configurado.');
  const body = openai
    ? {
        model,
        messages: [
          { role: 'system', content: RESEARCH_PROMPT },
          { role: 'user', content: JSON.stringify(input) },
        ],
        response_format: { type: 'json_object' },
        max_completion_tokens: 3500,
      }
    : {
        model,
        system: RESEARCH_PROMPT,
        max_tokens: 3500,
        temperature: 0.1,
        messages: [{ role: 'user', content: JSON.stringify(input) }],
      };
  const response = await fetch(
    openai ? 'https://api.openai.com/v1/chat/completions' : 'https://api.anthropic.com/v1/messages',
    {
      method: 'POST',
      headers: openai
        ? { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }
        : {
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
          },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    },
  );
  if (!response.ok) {
    const error: any = new Error('Falha no fornecedor de IA');
    error.providerStatus = response.status;
    throw error;
  }
  const json: any = await response.json();
  const raw = openai
    ? json.choices?.[0]?.message?.content
    : json.content
        ?.filter((c: any) => c.type === 'text')
        .map((c: any) => c.text)
        .join('');
  return { result: resultSchema.parse(JSON.parse(raw)), model, provider };
}
export async function analyse(a: any, onAttempt: () => Promise<void>) {
  if (!realAnalysisEnabled())
    return { result: demoResult(), model: 'demonstracao-fixa-v1', provider: 'demonstracao' };
  if (activeProtocol.status === 'demonstracao')
    return fail(
      422,
      'PROTOCOL',
      'Crie uma avaliação com o protocolo referenciado para analisar com IA.',
    );
  if (config.production && activeProtocol.status !== 'revisto')
    return fail(422, 'PROTOCOL', 'A utilização clínica exige revisão do protocolo.');
  const input = await prepareInput(a);
  const providers: [typeof config.AI_PROVIDER, typeof config.AI_PROVIDER] = [
    config.AI_PROVIDER,
    config.AI_PROVIDER === 'openrouter'
      ? 'openrouter'
      : config.AI_PROVIDER === 'openai'
        ? 'anthropic'
        : 'openai',
  ];
  let last: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      await onAttempt();
      const provider = providers[i < 2 ? 0 : 1];
      const output =
        provider === 'openrouter' ? await callOpenRouter(input) : await call(provider, input);
      if (activeProtocol.status === 'referenciado') {
        validateRuleOutput(output.result, input.decisao_regra);
        validateExploratory(output.result, input.respostas);
      }
      if (
        activeProtocol.status === 'revisto' &&
        !['sem_indicios', 'inconclusivo'].includes(output.result.classificacao) &&
        !compatibleEvidence(input.respostas)
      )
        throw new Error('Classificação incompatível com regras revistas');
      if (
        activeProtocol.status === 'revisto' &&
        !['sem_indicios', 'inconclusivo'].includes(output.result.classificacao) &&
        !compatibleSupport(input.respostas, output.result.classificacao)
      )
        throw new Error('Nível de apoio incompatível com regras revistas');
      if (
        !/presencial/i.test(output.result.aviso) ||
        !/diagn[oó]stico definitivo/i.test(output.result.aviso)
      )
        throw new Error('Aviso incompleto');
      if (activeProtocol.status === 'referenciado') {
        output.result.aviso =
          'PROTOCOLO ACADÉMICO NÃO VALIDADO. Não é diagnóstico definitivo; exige avaliação presencial por profissional especializado. ' +
          output.result.aviso;
      }
      return {
        ...output,
        observationSummary: input.resumo_observacoes,
        ruleSummary: activeProtocol.status === 'referenciado' ? input.decisao_regra : undefined,
      };
    } catch (e: any) {
      last = e;
      if (e.code === 'BUDGET') throw e;
      if ([400, 401, 402, 403, 404].includes(e.providerStatus) || e.code === 'AI_CONFIG') break;
    }
  }
  throw last;
}
