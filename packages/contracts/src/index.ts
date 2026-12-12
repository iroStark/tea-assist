import { z } from 'zod';
export const roles = ['cuidador', 'educador', 'profissional', 'administrador'] as const;
export const roleLabels: Record<string, string> = {
  cuidador: 'Cuidador',
  educador: 'Educador',
  profissional: 'Profissional de saúde',
  administrador: 'Administrador',
};
export const classifications = [
  'sem_indicios',
  'leve',
  'moderado',
  'severo',
  'inconclusivo',
] as const;
export const classificationLabels: Record<string, string> = {
  sem_indicios: 'Sem indícios nos dados registados',
  inconclusivo: 'Informação clínica inconclusiva',
  leve: 'Compatibilidade registada · apoio nível 1',
  moderado: 'Compatibilidade registada · apoio nível 2',
  severo: 'Compatibilidade registada · apoio nível 3',
};
export const stateLabels: Record<string, string> = {
  rascunho: 'Rascunho',
  em_fila: 'Em fila',
  em_analise: 'Em análise',
  concluida: 'Concluída',
  falhou: 'Falhou',
  cancelado: 'Cancelado',
  pendente: 'Pendente',
  activo: 'Activo',
  bloqueado: 'Bloqueado',
};
export const domains = {
  A: 'Comunicação e interacção social',
  B: 'Comportamentos e sensorial',
  C: 'História do desenvolvimento',
  D: 'Impacto e necessidade de apoio',
};
export const frequencies = ['Nunca', 'Raramente', 'Às vezes', 'Frequentemente', 'Sempre'];
export const text = (max = 4000) => z.string().trim().max(max);
export const uuid = z.string().uuid();
export const emailSchema = z.string().trim().toLowerCase().email().max(200);
export const passwordSchema = z.string().min(12, 'Utilize pelo menos 12 caracteres.').max(128);
export const registerSchema = z
  .object({
    nome: text(150).min(2),
    email: emailSchema,
    password: passwordSchema,
    perfil: z.enum(['cuidador', 'educador', 'profissional']),
    termos: z.literal(true),
  })
  .strict();
export const loginSchema = z
  .object({ email: emailSchema, password: z.string().min(1).max(128) })
  .strict();
const validDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) =>
      !Number.isNaN(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v &&
      v <= new Date().toISOString().slice(0, 10),
    'Introduza uma data válida, não futura.',
  );
export const childSchema = z
  .object({
    nome: text(150).min(2),
    data_nascimento: validDate,
    sexo: z.enum(['masculino', 'feminino', 'nao_informado']),
    escola: text(150).default(''),
    classe: text(80).default(''),
    contexto_familiar: text().default(''),
    historial_clinico: text().default(''),
  })
  .strict();
export const childCreateSchema = childSchema.extend({
  representacao: text(300).min(5),
  consentimento: z.literal(true),
  representante: text(150).min(2),
});
export const answersSchema = z.record(
  z.string().max(60),
  z.union([z.number().int().min(0).max(4), text(1000), z.null()]),
);
export const draftSchema = z
  .object({ respostas: answersSchema, observacoes: text(), revisao: z.number().int().min(0) })
  .strict();
export const resultSchema = z
  .object({
    analise_exploratoria: z
      .object({
        sintese: text(3000).min(20),
        hipoteses: z
          .array(
            z
              .object({
                descricao: text(1500).min(5),
                evidencias: z.array(text(300).min(2)).min(1).max(12),
                limites: text(1500).min(5),
              })
              .strict(),
          )
          .min(1)
          .max(5),
        prioridades: z.array(text(1500).min(5)).min(1).max(8),
        perguntas: z.array(text(500).min(5)).min(1).max(8),
        comparacao_anterior: text(2000).min(5),
        referencias: z.array(z.enum(['CDC', 'NICE', 'HYMAN2020', 'LORD2018'])).min(1),
      })
      .strict()
      .optional(),
    classificacao: z.enum(classifications),
    confianca: z.enum(['baixa', 'media', 'alta']),
    justificacao: z
      .object({ A: text().min(5), B: text().min(5), C: text().min(5), D: text().min(5) })
      .strict(),
    prognostico: text(6000).min(5),
    recomendacoes_clinicas: z.array(text(1500).min(2)).min(1).max(15),
    recomendacoes_escolares: z.array(text(1500).min(2)).min(1).max(15),
    orientacoes_familia: z.array(text(1500).min(2)).min(1).max(15),
    aviso: text(1500).min(10),
  })
  .strict();
export const reviewSchema = z
  .object({
    concordancia: z.boolean(),
    observacao: text(),
    comparacao_ia: text().optional(),
    comparacao_sistema: text().optional(),
    avaliacao_propria: text().optional(),
    plano_acompanhamento: text().optional(),
    classificacao_alternativa: z.enum(classifications).nullable().optional(),
  })
  .strict()
  .refine((v) => v.concordancia || v.observacao.length >= 5, 'Explique a discordância.');
export const reportSchema = z
  .object({
    crianca_id: uuid,
    avaliacao_ids: z.array(uuid).min(1).max(20),
    finalidade: z.enum(['clinico', 'escolar', 'familiar']),
  })
  .strict();
export type ChildInput = z.infer<typeof childSchema>;
export type ResultData = z.infer<typeof resultSchema>;
export type Role = (typeof roles)[number];
export type User = {
  id: string;
  nome: string;
  email: string;
  perfil: Role;
  estado: string;
  email_verificado: boolean;
};
export type Child = ChildInput & {
  id: string;
  codigo: string;
  idade_meses: number;
  permissoes: { gerir: boolean; exportar: boolean };
  consentimento_activo: boolean;
  avaliacoes_total?: number;
  ultima_avaliacao?: string;
};
export type Assessment = {
  id: string;
  crianca_id: string;
  avaliador_id: string;
  avaliador_nome?: string;
  crianca_nome?: string;
  codigo?: string;
  data: string;
  estado: string;
  respostas: Record<string, number | string | null>;
  observacoes: string;
  revisao: number;
  idade_meses: number;
  versao_questionario: string;
  pontuacoes: Record<string, { total: number; respondidos: number; maximo: number }>;
  resultado?: ResultData & {
    id: string;
    demo: boolean;
    modelo_ia: string;
    resumo_observacoes?: { id: string; dominio: string; pergunta: string; resposta: string }[];
    versao_prompt?: string;
    resumo_regras?: {
      classificacao: string;
      perfilCompativel: boolean;
      motivos: string[];
      apoio: { A: string; B: string };
      versao: string;
    };
    concordancia_profissional: boolean | null;
  };
  versao_regras?: string;
  erro?: string;
};
export function ageMonths(birth: string, at = new Date()) {
  const b = new Date(`${birth}T00:00:00Z`);
  let months = (at.getUTCFullYear() - b.getUTCFullYear()) * 12 + at.getUTCMonth() - b.getUTCMonth();
  if (at.getUTCDate() < b.getUTCDate()) months--;
  return months;
}
export const ageLabel = (months: number) =>
  `${Math.floor(months / 12)} anos${months % 12 ? ` e ${months % 12} meses` : ''}`;
