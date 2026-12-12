import type { ResultData } from '../../contracts/src';
import { frequencies } from '../../contracts/src';
import type { Question } from './index';

// A literal description of reported answers, with no diagnostic cut-offs.
export function summariseObservations(answers: Record<string, unknown>, questions: Question[]) {
  return questions
    .filter((q) => !q.professionalOnly)
    .map((q) => {
      const value = answers[q.id];
      const resposta =
        value == null || value === ''
          ? 'Informação indisponível'
          : q.type === 'frequency' && typeof value === 'number' && frequencies[value]
            ? `${value} · ${frequencies[value]}`
            : q.type === 'text'
              ? String(value)
              : (q.options?.find((o) => o.value === value)?.label ?? 'Informação indisponível');
      return { id: q.id, dominio: q.domain, pergunta: q.label, resposta };
    });
}

export function validateExploratory(result: ResultData, answers: Record<string, unknown>) {
  const analysis = result.analise_exploratoria;
  if (!analysis) throw new Error('Falta análise individualizada.');
  for (const hypothesis of analysis.hipoteses) {
    if (hypothesis.evidencias.some((id) => answers[id] === undefined || answers[id] === null))
      throw new Error('Hipótese sem ligação a respostas disponíveis.');
  }
}
