import type { Question } from '../../../../packages/assessment-config/src';
import { frequencies } from '../../../../packages/contracts/src';

export function visibleQuestions(questions: Question[], canAppraise: boolean) {
  return questions.filter((question) => !question.professionalOnly || canAppraise);
}

export function reviewAnswer(question: Question, value: unknown): string {
  const missing = question.required ? 'Por completar' : 'Não preenchido (opcional)';
  if (value === undefined || value === '') return missing;
  if (value === null) return 'Não sei informar';
  if (question.type === 'text') {
    return typeof value === 'string' && value.trim() ? value : missing;
  }
  if (question.type === 'frequency') {
    return typeof value === 'number' && Number.isInteger(value) && frequencies[value]
      ? `${value} · ${frequencies[value]}`
      : 'Resposta inválida — rever';
  }
  return (
    question.options?.find((option) => option.value === value)?.label ?? 'Resposta inválida — rever'
  );
}
