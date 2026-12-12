import { referencedProtocol } from '../../../../packages/assessment-config/src/referenced';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { config } from '../config/index';
import {
  protocol as demoProtocol,
  type Question,
} from '../../../../packages/assessment-config/src';
const q = z.object({
  id: z.string().min(1),
  domain: z.enum(['A', 'B', 'C', 'D']),
  label: z.string().min(1),
  hint: z.string(),
  type: z.enum(['frequency', 'choice']),
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
  required: z.boolean(),
  reverse: z.boolean().optional(),
});
export const protocolSchema = z
  .object({
    version: z.string().min(1),
    status: z.literal('revisto'),
    source: z.string().min(1),
    reviewedBy: z.string().min(3),
    reviewedAt: z.string().date(),
    questions: z.array(q).min(4),
    rules: z.object({
      A: z.array(z.object({ id: z.string(), minimum: z.number().int().min(0).max(4) })).min(1),
      B: z.array(z.object({ id: z.string(), minimum: z.number().int().min(0).max(4) })).min(1),
      C: z.object({ id: z.string(), value: z.string() }),
      D: z.object({
        id: z.string(),
        classifications: z.record(z.enum(['sem_indicios', 'leve', 'moderado', 'severo'])),
      }),
      contradictions: z
        .array(
          z.object({
            when: z
              .array(z.object({ id: z.string(), value: z.union([z.string(), z.number()]) }))
              .min(2),
            message: z.string().min(1),
          }),
        )
        .default([]),
    }),
  })
  .superRefine((p, ctx) => {
    const error = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    if (new Set(p.questions.map((q) => q.id)).size !== p.questions.length)
      error('IDs de perguntas devem ser únicos.');
    for (const question of p.questions) {
      if (
        question.type === 'choice' &&
        (!question.options?.length ||
          new Set(question.options.map((o) => o.value)).size !== question.options.length)
      )
        error(`Opções inválidas: ${question.id}`);
    }
    for (const domain of ['A', 'B'] as const)
      for (const rule of p.rules[domain])
        if (
          !p.questions.some(
            (q) => q.id === rule.id && q.domain === domain && q.type === 'frequency',
          )
        )
          error(`Regra ${domain} refere pergunta incompatível.`);
    const c = p.questions.find((q) => q.id === p.rules.C.id);
    if (c?.domain !== 'C' || !c.options?.some((o) => o.value === p.rules.C.value))
      error('Regra C incompatível.');
    const d = p.questions.find((q) => q.id === p.rules.D.id);
    if (d?.domain !== 'D' || d.type !== 'choice' || !Object.keys(p.rules.D.classifications).length)
      error('Regra D incompatível.');
    for (const value of Object.keys(p.rules.D.classifications))
      if (!d?.options?.some((o) => o.value === value))
        error('A regra D refere uma opção desconhecida.');
    for (const rule of p.rules.contradictions)
      for (const term of rule.when)
        if (!p.questions.some((q) => q.id === term.id))
          error('Regra de coerência refere pergunta desconhecida.');
  });
export const activeProtocol = config.PROTOCOL_PATH
  ? protocolSchema.parse(JSON.parse(readFileSync(config.PROTOCOL_PATH, 'utf8')))
  : config.PROTOCOL_PRESET === 'referenciado'
    ? referencedProtocol
    : demoProtocol;
export const questions: Question[] = activeProtocol.questions;
export function consistencyErrors(answers: Record<string, unknown>) {
  if (!('rules' in activeProtocol)) return [];
  return activeProtocol.rules.contradictions
    .filter((r) => r.when.every((t) => answers[t.id] === t.value))
    .map((r) => r.message);
}
export function compatibleEvidence(answers: Record<string, unknown>) {
  if (!('rules' in activeProtocol)) return false;
  const r = activeProtocol.rules;
  const meets = (rule: { id: string; minimum: number }) => {
    const value = answers[rule.id];
    return (
      typeof value === 'number' &&
      (questions.find((q) => q.id === rule.id)?.reverse ? 4 - value : value) >= rule.minimum
    );
  };
  return r.A.every(meets) && r.B.every(meets) && answers[r.C.id] === r.C.value;
}
export function compatibleSupport(answers: Record<string, unknown>, classification: string) {
  if (!('rules' in activeProtocol)) return false;
  const r = activeProtocol.rules.D;
  return r.classifications[String(answers[r.id])] === classification;
}
