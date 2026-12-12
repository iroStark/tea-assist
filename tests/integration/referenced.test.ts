import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateReferencedRules,
  validateRuleOutput,
} from '../../packages/assessment-config/src/referenced';
import { callOpenRouter } from '../../apps/api/src/integrations/openrouter';
import { config } from '../../apps/api/src/config';
import { demoResult } from '../../apps/api/src/integrations/ai';
const complete = () =>
  Object.fromEntries([
    ...['A1', 'A2', 'A3', 'B1', 'B2', 'C', 'D', 'E', 'contextos', 'confirmacao'].map((k) => [
      `clin_${k}`,
      'sim',
    ]),
    ['clin_B3', 'nao'],
    ['clin_B4', 'nao'],
    ['clin_apoio_A', '2'],
    ['clin_apoio_B', '2'],
    ['clin_fundamentacao', 'Fundamentação inteiramente fictícia de um profissional para teste.'],
  ]);
test('Critérios 3A + pelo menos 2B, C, D, E e apreciação profissional', () => {
  const answers = complete();
  assert.equal(evaluateReferencedRules(answers, true).classificacao, 'moderado');
  for (const field of [
    'clin_A1',
    'clin_A2',
    'clin_A3',
    'clin_C',
    'clin_D',
    'clin_E',
    'clin_contextos',
  ])
    assert.equal(
      evaluateReferencedRules({ ...answers, [field]: 'nao' }, true).classificacao,
      'inconclusivo',
      field,
    );
  assert.equal(
    evaluateReferencedRules({ ...answers, clin_B2: 'nao' }, true).classificacao,
    'inconclusivo',
  );
  assert.equal(
    evaluateReferencedRules({ ...answers, clin_B3: 'sim', clin_B4: 'sim' }, true).classificacao,
    'moderado',
  );
  assert.equal(evaluateReferencedRules(answers, false).classificacao, 'inconclusivo');
});
test('Ausência, frequências e apoios diferentes não viram gravidade automática', () => {
  assert.equal(
    evaluateReferencedRules({ A1: 4, A2: 4, A3: 4, B1: 4, B2: 4, B3: 4, B4: 4 }, true)
      .classificacao,
    'inconclusivo',
  );
  assert.equal(
    evaluateReferencedRules({ ...complete(), clin_C: 'incerto' }, true).classificacao,
    'inconclusivo',
  );
  const different = evaluateReferencedRules({ ...complete(), clin_apoio_B: '3' }, true);
  assert.equal(different.classificacao, 'inconclusivo');
  assert.deepEqual(different.apoio, { A: '2', B: '3' });
  assert.equal(different.perfilCompativel, true);
  assert.equal(
    evaluateReferencedRules({ ...complete(), clin_fundamentacao: '' }, true).classificacao,
    'inconclusivo',
  );
});
test('OpenRouter usa endpoint, schema estrito e filtros de privacidade; rejeita erros', async () => {
  const old = config.OPENROUTER_API_KEY;
  config.OPENROUTER_API_KEY = 'chave-ficticia-do-teste';
  try {
    let body: any;
    const transport: typeof fetch = async (url, init) => {
      assert.equal(url, 'https://openrouter.ai/api/v1/chat/completions');
      body = JSON.parse(String(init?.body));
      return new Response(
        JSON.stringify({
          model: 'openai/gpt-4.1-mini',
          choices: [
            {
              finish_reason: 'stop',
              message: { content: JSON.stringify(demoResult('inconclusivo')) },
            },
          ],
        }),
        { status: 200 },
      );
    };
    const out = await callOpenRouter({ caso: 'ficticio', respostas: { A1: 0 } }, transport);
    assert.deepEqual(
      body.response_format.json_schema.schema.properties.analise_exploratoria.properties.hipoteses
        .items.properties.evidencias.items.enum,
      ['A1'],
    );
    assert.equal(
      body.response_format.json_schema.schema.properties.justificacao.properties.A.enum,
      undefined,
    );
    assert.equal(out.provider, 'openrouter');
    assert.equal(out.result.classificacao, 'inconclusivo');
    assert.equal(body.response_format.json_schema.strict, true);
    assert.deepEqual(body.provider, {
      require_parameters: true,
      data_collection: 'deny',
      zdr: true,
    });
    assert(!JSON.stringify(body).includes(config.OPENROUTER_API_KEY));
    await assert.rejects(
      () => callOpenRouter({}, async () => new Response('{}', { status: 402 })),
      /Saldo/,
    );
    await assert.rejects(
      () =>
        callOpenRouter(
          {},
          async () =>
            new Response(
              JSON.stringify({
                choices: [{ finish_reason: 'length', message: { content: '{}' } }],
              }),
              { status: 200 },
            ),
        ),
      /incompleta/,
    );
    await assert.rejects(() =>
      callOpenRouter(
        {},
        async () =>
          new Response(
            JSON.stringify({
              choices: [
                { finish_reason: 'stop', message: { content: '{"classificacao":"certeza"}' } },
              ],
            }),
            { status: 200 },
          ),
      ),
    );
  } finally {
    config.OPENROUTER_API_KEY = old;
  }
});

test('A IA não pode alterar a decisão nem fabricar confiança para dados inconclusivos', () => {
  const decision = evaluateReferencedRules({}, false);
  assert.throws(
    () => validateRuleOutput({ classificacao: 'leve', confianca: 'baixa' }, decision),
    /diverge/,
  );
  assert.throws(
    () => validateRuleOutput({ classificacao: 'inconclusivo', confianca: 'alta' }, decision),
    /Confiança/,
  );
  assert.doesNotThrow(() =>
    validateRuleOutput({ classificacao: 'inconclusivo', confianca: 'baixa' }, decision),
  );
});
