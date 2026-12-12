import { test } from 'node:test';
import assert from 'node:assert/strict';
import { referencedProtocol } from '../../packages/assessment-config/src/referenced';
import { reviewAnswer, visibleQuestions } from '../../apps/web/src/features/assessment-review';

const questions = referencedProtocol.questions;
const question = (id: string) => questions.find((q) => q.id === id)!;

test('Revisão mostra apenas as perguntas disponíveis para o perfil', () => {
  for (const canAppraise of [false, true]) {
    const visible = visibleQuestions(questions, canAppraise);
    assert.equal(
      visible.some((q) => q.professionalOnly),
      canAppraise,
    );
    assert.ok(visible.some((q) => q.id === 'A1'));
  }
});

test('Revisão preserva texto, escolhas, frequência zero e informação desconhecida', () => {
  assert.equal(
    reviewAnswer(question('clin_fundamentacao'), 'Observações registadas.'),
    'Observações registadas.',
  );
  assert.equal(reviewAnswer(question('clin_A1'), 'sim'), 'Sim, fundamentado');
  assert.equal(reviewAnswer(question('A1'), 0), '0 · Nunca');
  assert.equal(reviewAnswer(question('A1'), null), 'Não sei informar');
  assert.equal(reviewAnswer(question('A1'), undefined), 'Por completar');
  assert.equal(reviewAnswer(question('clin_A1'), undefined), 'Não preenchido (opcional)');
  assert.equal(reviewAnswer(question('clin_fundamentacao'), '   '), 'Não preenchido (opcional)');
  assert.equal(reviewAnswer(question('A1'), 5), 'Resposta inválida — rever');
});
