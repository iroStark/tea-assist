import { protocol, type Question } from './index';
export const clinicalSources = [
  {
    title: 'CDC — Clinical Testing and Diagnosis for ASD',
    url: 'https://www.cdc.gov/autism/hcp/diagnosis/index.html',
  },
  {
    title: 'NICE CG128 — Recommendations',
    url: 'https://www.nice.org.uk/guidance/cg128/chapter/Recommendations',
  },
  {
    title: 'Hyman, Levy e Myers (2020), Pediatrics',
    url: 'https://doi.org/10.1542/peds.2019-3447',
  },
  {
    title: 'Lord, Elsabbagh, Baird e Veenstra-Vanderweele (2018), Lancet',
    url: 'https://doi.org/10.1016/S0140-6736(18)31129-2',
  },
];
const options = [
  { value: 'sim', label: 'Sim, fundamentado' },
  { value: 'nao', label: 'Não, após apreciação' },
  { value: 'incerto', label: 'Ainda não foi possível apreciar' },
];
const clinical = (
  id: string,
  domain: Question['domain'],
  label: string,
  hint: string,
): Question => ({
  id,
  domain,
  label,
  hint,
  type: 'choice',
  required: false,
  professionalOnly: true,
  options,
});
export const referencedProtocol = {
  version: 'referenciado-2026-10-v1',
  status: 'referenciado',
  source:
    'Adaptação académica própria com referências CDC/APA, NICE, Hyman et al. e Lord et al.; não é um instrumento validado.',
  sources: clinicalSources,
  questions: [
    ...protocol.questions.map((q) => ({ ...q })),
    {
      id: 'B4',
      domain: 'B',
      label: 'Mantém interesses muito concentrados, difíceis de interromper ou partilhar?',
      hint: 'Descreva intensidade, contexto e impacto nas observações; frequência não estabelece um critério clínico.',
      type: 'frequency',
      required: true,
    },
    clinical(
      'clin_A1',
      'A',
      'Apreciação profissional: reciprocidade social',
      'Considere persistência, desenvolvimento e exemplos em diferentes contextos.',
    ),
    clinical(
      'clin_A2',
      'A',
      'Apreciação profissional: comunicação não verbal',
      'Considere a integração dos diferentes meios de comunicação, sem reduzir a apreciação ao contacto visual.',
    ),
    clinical(
      'clin_A3',
      'A',
      'Apreciação profissional: relações e participação social',
      'Considere contexto, desenvolvimento e oportunidades de interacção.',
    ),
    clinical(
      'clin_B1',
      'B',
      'Apreciação profissional: padrões repetitivos',
      'Inclua a história e a observação, sem deduzir presença pela pontuação de frequência.',
    ),
    clinical(
      'clin_B2',
      'B',
      'Apreciação profissional: rigidez e rotinas',
      'Registe a fundamentação nas observações.',
    ),
    clinical(
      'clin_B3',
      'B',
      'Apreciação profissional: interesses restritos',
      'Considere a intensidade e o contexto.',
    ),
    clinical(
      'clin_B4',
      'B',
      'Apreciação profissional: particularidades sensoriais',
      'Considere respostas aumentadas, reduzidas ou interesses sensoriais particulares.',
    ),
    clinical(
      'clin_C',
      'C',
      'Apreciação profissional: história de início',
      'Distingua início dos sinais e idade do reconhecimento. Falta de registos não equivale a ausência.',
    ),
    clinical(
      'clin_D',
      'D',
      'Apreciação profissional: impacto funcional relevante',
      'Considere o funcionamento actual e os apoios já existentes.',
    ),
    clinical(
      'clin_E',
      'D',
      'Apreciação profissional: critério diferencial E',
      'Assinale sim apenas após apreciar se o perfil não é melhor explicado por deficiência intelectual ou atraso global. Estas condições podem coexistir com TEA.',
    ),
    clinical(
      'clin_contextos',
      'D',
      'Foram consideradas fontes, contextos e observação profissional?',
      'Registe nas observações as fontes consultadas, discrepâncias e limites da informação.',
    ),
    ...(['A', 'B'] as const).map((domain) => ({
      id: `clin_apoio_${domain}`,
      domain: 'D' as const,
      label: `Nível de apoio apreciado pelo profissional no domínio ${domain}`,
      hint: 'A e B são apreciados separadamente; não usar soma de frequências.',
      type: 'choice' as const,
      required: false,
      professionalOnly: true,
      options: [
        { value: '1', label: 'Nível 1 — necessita de apoio' },
        { value: '2', label: 'Nível 2 — apoio substancial' },
        { value: '3', label: 'Nível 3 — apoio muito substancial' },
        { value: 'incerto', label: 'Ainda não foi apreciado' },
      ],
    })),
    {
      id: 'clin_fundamentacao',
      domain: 'D',
      label: 'Fundamentação da apreciação profissional',
      hint: 'Indique fontes, contextos, observação, diferenciais e fundamento dos níveis de apoio. Não inclua identificadores pessoais.',
      type: 'text',
      required: false,
      professionalOnly: true,
    },
    clinical(
      'clin_confirmacao',
      'D',
      'Confirmo que registei uma apreciação profissional fundamentada',
      'Esta declaração é guardada com o autor da avaliação. Não significa validação do questionário ou diagnóstico automático.',
    ),
  ] satisfies Question[],
};
export type RuleDecision = {
  classificacao: 'sem_indicios' | 'leve' | 'moderado' | 'severo' | 'inconclusivo';
  perfilCompativel: boolean;
  motivos: string[];
  apoio: { A: string; B: string };
  versao: string;
};
export function evaluateReferencedRules(
  a: Record<string, unknown>,
  verifiedProfessional: boolean,
): RuleDecision {
  const base: RuleDecision = {
    classificacao: 'inconclusivo',
    perfilCompativel: false,
    motivos: [],
    apoio: { A: String(a.clin_apoio_A ?? 'incerto'), B: String(a.clin_apoio_B ?? 'incerto') },
    versao: referencedProtocol.version,
  };
  if (
    !verifiedProfessional ||
    a.clin_confirmacao !== 'sim' ||
    typeof a.clin_fundamentacao !== 'string' ||
    a.clin_fundamentacao.trim().length < 20
  ) {
    base.motivos.push('Falta apreciação profissional fundamentada.');
    return base;
  }
  const keys = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'B4', 'C', 'D', 'E', 'contextos'];
  if (keys.some((k) => !['sim', 'nao'].includes(String(a[`clin_${k}`])))) {
    base.motivos.push('Existem critérios ou contextos ainda não apreciados.');
    return base;
  }
  const social = ['A1', 'A2', 'A3'].every((k) => a[`clin_${k}`] === 'sim');
  const behaviours = ['B1', 'B2', 'B3', 'B4'].filter((k) => a[`clin_${k}`] === 'sim').length;
  base.perfilCompativel =
    social &&
    behaviours >= 2 &&
    ['C', 'D', 'E', 'contextos'].every((k) => a[`clin_${k}`] === 'sim');
  if (!base.perfilCompativel) {
    base.motivos.push(
      'A combinação necessária de critérios não está fundamentada. Isto não exclui TEA nem outras necessidades de apoio.',
    );
    return base;
  }
  if (!['1', '2', '3'].includes(base.apoio.A) || !['1', '2', '3'].includes(base.apoio.B)) {
    base.motivos.push('Perfil compatível registado; níveis de apoio ainda não apreciados.');
    return base;
  }
  if (base.apoio.A !== base.apoio.B) {
    base.motivos.push(
      'Os níveis de apoio A e B diferem; conservar ambos, sem os reduzir a uma categoria global.',
    );
    return base;
  }
  base.classificacao = ({ 1: 'leve', 2: 'moderado', 3: 'severo' } as const)[
    base.apoio.A as '1' | '2' | '3'
  ];
  base.motivos.push(
    'Compatibilidade dos critérios registados e níveis de apoio profissionais coincidentes. Exige interpretação presencial; não é diagnóstico automático.',
  );
  return base;
}

export function validateRuleOutput(
  result: { classificacao: string; confianca: string },
  decision: RuleDecision,
) {
  if (result.classificacao !== decision.classificacao)
    throw new Error('Resposta diverge da decisão determinística.');
  if (result.classificacao === 'inconclusivo' && result.confianca !== 'baixa')
    throw new Error('Confiança incompatível com dados inconclusivos.');
}
