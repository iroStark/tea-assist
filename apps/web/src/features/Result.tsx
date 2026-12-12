import { useState, type FormEvent } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Combobox,
  Icon,
  PageHeader,
  TextArea,
} from '../../../../packages/ui/src';
import { classificationLabels, domains, type Assessment } from '../../../../packages/contracts/src';
import { useAuth, useData, DataState, useToast, queryClient } from '../app/providers';
import { useQuery } from '@tanstack/react-query';
import { clinicalSources } from '../../../../packages/assessment-config/src/referenced';
import { date, post, patch, request, get } from '../lib/api';
export function Result() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth(),
    toast = useToast();
  const {
    data: a,
    isLoading,
    error,
  } = useQuery({
    queryKey: [`/avaliacoes/${id}`],
    staleTime: 0,
    refetchOnMount: 'always',
    queryFn: () => get<Assessment>(`/avaliacoes/${id}`),
    refetchInterval: (q) =>
      ['em_fila', 'em_analise'].includes(q.state.data?.estado ?? '') ? 2000 : false,
  });
  const r = a?.resultado;
  const { data: reviews } = useData<any[]>(`/resultados/${r?.id}/revisoes`, !!r);
  const [agree, setAgree] = useState(''),
    [alternative, setAlternative] = useState(''),
    [busy, setBusy] = useState(false),
    [tab, setTab] = useState('resumo');
  async function review(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      await post(`/resultados/${r!.id}/revisoes`, {
        concordancia: agree === 'sim',
        observacao: String(new FormData(form).get('observacao') ?? ''),
        classificacao_alternativa: agree === 'nao' ? alternative || null : null,
        ...Object.fromEntries(
          ['comparacao_ia', 'comparacao_sistema', 'avaliacao_propria', 'plano_acompanhamento'].map(
            (key) => [key, String(new FormData(form).get(key) ?? '')],
          ),
        ),
      });
      await queryClient.invalidateQueries();
      toast('Revisão profissional registada.');
      form.reset();
      setAgree('');
      setAlternative('');
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  async function newAssessment() {
    if (!a) return;
    setBusy(true);
    try {
      const protocol = await get<{ questions: { id: string; professionalOnly?: boolean }[] }>(
        '/questionarios/activo',
      );
      // A new author must record their own professional appraisal and confirmation.
      const allowed = new Set(
        protocol.questions.filter((q) => !q.professionalOnly).map((q) => q.id),
      );
      const created = await post<Assessment>('/avaliacoes', { crianca_id: a.crianca_id });
      await patch(`/avaliacoes/${created.id}`, {
        respostas: Object.fromEntries(
          Object.entries(a.respostas).filter(([key]) => allowed.has(key)),
        ),
        observacoes: a.observacoes,
        revisao: created.revisao,
      });
      await queryClient.invalidateQueries();
      toast('Novo rascunho criado. Confirme se as respostas continuam actuais antes de analisar.');
      navigate(`/avaliacoes/${created.id}/preencher`);
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="RESULTADO DA AVALIAÇÃO"
        title={a?.crianca_nome?.replace(' (fictício)', '') ?? 'A preparar a análise'}
        description={a ? `${date(a.data)} · ${a.avaliador_nome}` : undefined}
        action={
          a && (
            <Button
              onClick={() => navigate(`/criancas/${a.crianca_id}`)}
              variant="secondary"
              icon="child"
            >
              Ver perfil
            </Button>
          )
        }
      />
      <DataState loading={isLoading} error={error}>
        {a && !r && (
          <Card>
            <div className="empty-state">
              <div className="empty-icon">
                <Icon
                  name={a.estado === 'falhou' ? 'alert' : 'activity'}
                  size={30}
                  className={a.estado === 'em_analise' ? 'spin' : ''}
                />
              </div>
              <h2>
                {a.estado === 'falhou'
                  ? 'A análise não foi concluída'
                  : a.estado === 'em_analise'
                    ? 'A preparar o resultado'
                    : 'A avaliação aguarda processamento'}
              </h2>
              <p>
                {a.erro ||
                  'Pode sair deste ecrã. O trabalho continuará e o resultado ficará no histórico.'}
              </p>
              {a.estado === 'falhou' && (
                <Button
                  icon="activity"
                  onClick={async () => {
                    try {
                      await request(`/avaliacoes/${id}/analisar`, {
                        method: 'POST',
                        body: {},
                        headers: { 'Idempotency-Key': crypto.randomUUID() },
                      });
                      await queryClient.invalidateQueries();
                    } catch (e: any) {
                      toast(e.message, 'error');
                    }
                  }}
                >
                  Tentar novamente
                </Button>
              )}
            </div>
          </Card>
        )}
        {r && (
          <div className="stack">
            {r.demo && (
              <Alert tone="warning">
                <strong>Resultado de demonstração.</strong> Exemplo fixo para testar o fluxo. Não
                interpreta clinicamente as respostas.
              </Alert>
            )}
            <Alert tone="warning">{r.aviso}</Alert>
            <Card className="result-heading">
              <Badge>Análise exploratória da IA</Badge>
              <h2>
                {r.analise_exploratoria
                  ? 'Leitura individual das respostas'
                  : 'Resultado guardado anteriormente'}
              </h2>
              <p>{r.analise_exploratoria?.sintese ?? r.prognostico}</p>
              {!r.demo && !r.analise_exploratoria && (
                <p>
                  Este resultado foi produzido pela versão anterior. Uma nova avaliação utiliza a
                  análise individualizada; o histórico permanece preservado.
                </p>
              )}
            </Card>
            <nav className="page-tabs" aria-label="Secções do resultado">
              {[
                ['resumo', 'Resumo e recomendações'],
                ['fundamentacao', 'Dados e regras do sistema'],
                ['revisao', 'Revisão profissional'],
              ].map(([v, l]) => (
                <button key={v} className={tab === v ? 'active' : ''} onClick={() => setTab(v)}>
                  {l}
                </button>
              ))}
            </nav>
            {tab === 'resumo' && (
              <>
                {r.analise_exploratoria && (
                  <>
                    <Card
                      title="Hipóteses a explorar"
                      description="Possibilidades sugeridas pela IA para discussão, sem conclusão diagnóstica."
                    >
                      <div className="stack">
                        {r.analise_exploratoria.hipoteses.map((h, i) => (
                          <div key={i}>
                            <h3>{h.descricao}</h3>
                            <p>
                              <strong>Respostas que sustentam a hipótese:</strong>{' '}
                              {h.evidencias
                                .map((id) => {
                                  const observation = r.resumo_observacoes?.find(
                                    (o) => o.id === id,
                                  );
                                  return observation
                                    ? `${observation.pergunta} — ${observation.resposta}`
                                    : id;
                                })
                                .join('; ')}
                            </p>
                            <p>
                              <strong>Limites:</strong> {h.limites}
                            </p>
                          </div>
                        ))}
                      </div>
                    </Card>
                    <Card title="Prioridades de acompanhamento">
                      <ul className="recommendations">
                        {r.analise_exploratoria.prioridades.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </Card>
                    <Card title="Comparação com avaliações anteriores">
                      <p>{r.analise_exploratoria.comparacao_anterior}</p>
                    </Card>
                    <Card title="Questões para a próxima consulta">
                      <ul className="recommendations">
                        {r.analise_exploratoria.perguntas.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </Card>
                    <Card
                      title="Referências da análise"
                      description="As referências orientam a interpretação; não validam este questionário."
                    >
                      <ul>
                        {r.analise_exploratoria.referencias.map((id) => {
                          const source =
                            clinicalSources[['CDC', 'NICE', 'HYMAN2020', 'LORD2018'].indexOf(id)];
                          return (
                            <li key={id}>
                              <a href={source.url} target="_blank" rel="noreferrer">
                                {source.title}
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </Card>
                  </>
                )}
                <Card title="Perspectivas e limites do acompanhamento">
                  <p style={{ lineHeight: 1.9, fontSize: 14 }}>{r.prognostico}</p>
                </Card>
                <div className="split-grid">
                  <div className="stack">
                    {[
                      ['Acompanhamento clínico', r.recomendacoes_clinicas],
                      ['Contexto escolar', r.recomendacoes_escolares],
                    ].map(([title, items]) => (
                      <Card key={String(title)} title={String(title)}>
                        <ul className="recommendations">
                          {(items as string[]).map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </Card>
                    ))}
                  </div>
                  <Card title="Orientações para a família">
                    <ul className="recommendations">
                      {r.orientacoes_familia.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </Card>
                </div>
              </>
            )}
            {tab === 'fundamentacao' && (
              <div className="stack">
                <Card
                  title="Resultado das regras do sistema"
                  description="Aplica critérios registados; não é uma segunda opinião independente da IA."
                >
                  <p>
                    {classificationLabels[r.classificacao]} · Confiança clínica {r.confianca}
                  </p>
                  {r.resumo_regras && (
                    <>
                      <p>
                        Apoio A: {r.resumo_regras.apoio.A} · Apoio B: {r.resumo_regras.apoio.B}
                      </p>
                      <ul>
                        {r.resumo_regras.motivos.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </Card>
                {r.resumo_observacoes && (
                  <Card
                    title="Observações organizadas pelo sistema"
                    description="Transcrição das respostas, sem limiares diagnósticos."
                  >
                    {r.resumo_observacoes.map((o) => (
                      <div className="answer-summary" key={o.id}>
                        <span>
                          {o.dominio} · {o.pergunta}
                        </span>
                        <strong>{o.resposta}</strong>
                      </div>
                    ))}
                  </Card>
                )}
                <Card
                  title="Interpretação da IA por domínio"
                  description="Leitura das respostas e dos seus limites."
                >
                  <div className="stack">
                    {Object.entries(domains).map(([d, label]) => (
                      <div className="domain-explanation" key={d}>
                        <div className="domain-title">
                          <span className="domain-letter">{d}</span>
                          <h3>{label}</h3>
                        </div>
                        <p>{r.justificacao[d as keyof typeof domains]}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}
            {tab === 'revisao' && (
              <div className="split-grid">
                <Card
                  title="Apreciação do profissional"
                  description="A revisão é guardada com autor e data."
                >
                  {user?.perfil === 'profissional' && user.estado === 'activo' ? (
                    <form onSubmit={review} className="stack">
                      <Combobox
                        label="Concorda com a análise apresentada?"
                        value={agree}
                        onChange={setAgree}
                        options={[
                          { value: 'sim', label: 'Concordo' },
                          { value: 'nao', label: 'Discordo' },
                        ]}
                        required
                      />
                      {agree === 'nao' && (
                        <Combobox
                          label="Classificação alternativa, se aplicável"
                          value={alternative}
                          onChange={setAlternative}
                          options={[
                            { value: '', label: 'Não indicar' },
                            ...Object.entries(classificationLabels).map(([value, label]) => ({
                              value,
                              label,
                            })),
                          ]}
                        />
                      )}
                      <Card title="Elementos para comparação">
                        <p>
                          <strong>IA:</strong> {r.analise_exploratoria?.sintese ?? r.prognostico}
                        </p>
                        <p>
                          <strong>Sistema:</strong> {classificationLabels[r.classificacao]}.{' '}
                          {r.resumo_regras?.motivos.join(' ')}
                        </p>
                      </Card>
                      <TextArea
                        label="Comparação com a análise da IA"
                        name="comparacao_ia"
                        placeholder="Indique concordâncias, divergências e dados que a IA não considerou."
                      />
                      <TextArea
                        label="Comparação com as regras do sistema"
                        name="comparacao_sistema"
                        placeholder="Compare os critérios registados com a sua apreciação."
                      />
                      <TextArea
                        label="Avaliação própria e análises anteriores"
                        name="avaliacao_propria"
                        placeholder="Registe observação, instrumentos utilizados, datas, fontes e limitações."
                      />
                      <TextArea
                        label="Síntese e plano de acompanhamento"
                        name="plano_acompanhamento"
                        placeholder="Integre os dados disponíveis com a sua apreciação e defina os próximos passos."
                      />
                      <TextArea
                        label="Observação profissional"
                        name="observacao"
                        placeholder="Registe a fundamentação da sua apreciação"
                        required={agree === 'nao'}
                        minLength={agree === 'nao' ? 5 : undefined}
                      />
                      <Button type="submit" icon="check" loading={busy} disabled={!agree}>
                        Registar revisão
                      </Button>
                    </form>
                  ) : (
                    <Alert>
                      Esta acção está disponível aos profissionais de saúde verificados com acesso à
                      criança.
                    </Alert>
                  )}
                </Card>
                <Card title="Revisões registadas">
                  {reviews?.length ? (
                    reviews.map((x) => (
                      <div className="review-item" key={x.id}>
                        <Badge tone={x.concordancia ? 'green' : 'amber'}>
                          {x.concordancia ? 'Concorda' : 'Discorda'}
                        </Badge>
                        <p>{x.observacao || 'Sem observação adicional.'}</p>
                        {x.classificacao_alternativa && (
                          <p>
                            Classificação proposta pelo profissional:{' '}
                            {classificationLabels[x.classificacao_alternativa]}
                          </p>
                        )}
                        {[
                          ['Comparação com a IA', x.comparacao_ia],
                          ['Comparação com o sistema', x.comparacao_sistema],
                          ['Avaliação própria e anteriores', x.avaliacao_propria],
                          ['Síntese e plano', x.plano_acompanhamento],
                        ]
                          .filter(([, value]) => value)
                          .map(([label, value]) => (
                            <p key={label}>
                              <strong>{label}:</strong> {value}
                            </p>
                          ))}
                        <small>
                          {x.profissional} · {date(x.criado_em)}
                        </small>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm">Ainda sem revisão profissional.</p>
                  )}
                </Card>
              </div>
            )}
            <div className="inline" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div className="provenance">
                Questionário {a!.versao_questionario} · Modelo {r.modelo_ia}
              </div>
              <Button variant="secondary" loading={busy} onClick={newAssessment}>
                Rever numa nova avaliação
              </Button>
              <Button
                onClick={() => navigate(`/relatorios?crianca=${a!.crianca_id}`)}
                variant="secondary"
                icon="file"
              >
                Preparar relatório
              </Button>
            </div>
          </div>
        )}
      </DataState>
    </>
  );
}
