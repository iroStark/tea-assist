import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  summariseObservations,
  validateExploratory,
} from '../../packages/assessment-config/src/exploratory';
import { referencedProtocol } from '../../packages/assessment-config/src/referenced';
import { reviewSchema, resultSchema } from '../../packages/contracts/src';
import { demoResult } from '../../apps/api/src/integrations/ai';
import { reportHTML } from '../../apps/api/src/integrations/pdf';
const analysis = {
  sintese: 'Síntese fictícia com informação específica do caso.',
  hipoteses: [
    {
      descricao: 'Explorar a dificuldade relatada',
      evidencias: ['A1'],
      limites: 'Relato sem observação directa.',
    },
  ],
  prioridades: ['Recolher exemplos na escola.'],
  perguntas: ['Em que contextos acontece?'],
  comparacao_anterior: 'Sem avaliações anteriores.',
  referencias: ['NICE'] as const,
};
test('Observações distinguem zero, frequência alta e desconhecido, sem critérios clínicos', () => {
  const zero = summariseObservations(
    { A1: 0, A2: null, clin_A1: 'sim' },
    referencedProtocol.questions,
  );
  assert.equal(zero.find((q) => q.id === 'A1')?.resposta, '0 · Nunca');
  assert.equal(zero.find((q) => q.id === 'A2')?.resposta, 'Informação indisponível');
  assert.ok(!zero.some((q) => q.id === 'clin_A1'));
  assert.notDeepEqual(zero, summariseObservations({ A1: 4 }, referencedProtocol.questions));
});
test('Análise exige referências conhecidas e evidências que existam nas respostas', () => {
  const result = resultSchema.parse({
    ...demoResult('inconclusivo'),
    analise_exploratoria: analysis,
  });
  assert.doesNotThrow(() => validateExploratory(result, { A1: 0 }));
  assert.throws(() => validateExploratory(result, {}), /respostas/);
  assert.throws(() => validateExploratory(demoResult(), {}), /individualizada/);
  assert.throws(() =>
    resultSchema.parse({
      ...result,
      analise_exploratoria: { ...analysis, referencias: ['inventada'] },
    }),
  );
});
test('Comparação profissional conserva campos próprios sem substituir análise original', () => {
  const input = {
    concordancia: false,
    observacao: 'Precisa de avaliação adicional.',
    comparacao_ia: 'Divergência na leitura do contexto.',
    comparacao_sistema: 'Critérios incompletos.',
    avaliacao_propria: 'Observação própria fictícia.',
    plano_acompanhamento: 'Rever com escola e família.',
  };
  assert.deepEqual(reviewSchema.parse(input), input);
  assert.throws(() => reviewSchema.parse({ ...input, classificacao: 'leve' }));
});
test('Relatório inclui análise e comparação profissional com escape HTML', () => {
  const result = { ...demoResult('inconclusivo'), analise_exploratoria: analysis };
  const html = reportHTML({
    id: 'teste',
    data: '2026-10-16',
    finalidade: 'clinico',
    crianca: { nome: 'Fictícia', codigo: 'TESTE' },
    autor: 'Teste',
    avaliacoes: [
      {
        data: '2026-10-16',
        versao_questionario: 'teste',
        pontuacoes: {},
        resultado: result,
        revisoes: [
          {
            profissional: 'Teste',
            data: '2026-10-16',
            concordancia: false,
            observacao: 'Rever',
            avaliacao_propria: '<script>teste</script>',
          },
        ],
      },
    ],
  });
  assert.ok(html.includes(analysis.sintese));
  assert.ok(html.includes('Avaliação própria e anteriores'));
  assert.ok(!html.includes('<script>'));
});
