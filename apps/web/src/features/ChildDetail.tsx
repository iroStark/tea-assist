import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Combobox,
  DataTable,
  EmptyState,
  Field,
  Icon,
  Modal,
  PageHeader,
  TextArea,
} from '../../../../packages/ui/src';
import { ageLabel, type Child, type Assessment, domains } from '../../../../packages/contracts/src';
import { useData, DataState, useToast, queryClient } from '../app/providers';
import { get, post, request, date } from '../lib/api';
import { assessmentColumns } from './Dashboard';
export function Evolution({ rows }: { rows: Assessment[] }) {
  if (!rows.length)
    return (
      <EmptyState
        title="O percurso começa na primeira avaliação"
        description="As avaliações concluídas permitirão consultar as respostas ao longo do tempo."
        icon="chart"
      />
    );
  const versions = [...new Set(rows.map((a) => a.versao_questionario))];
  return (
    <div className="stack">
      <Alert>
        As pontuações descrevem as respostas registadas. Versões diferentes são apresentadas em
        séries separadas.
      </Alert>
      {versions.map((v) => {
        const group = rows.filter((a) => a.versao_questionario === v);
        return (
          <div key={v}>
            <h3>Questionário {v}</h3>
            {group.length < 2 ? (
              <p className="text-sm" style={{ marginTop: 10 }}>
                Existe uma avaliação. Uma próxima avaliação permitirá comparar as respostas.
              </p>
            ) : (
              <svg
                className="evolution-chart"
                viewBox="0 0 700 220"
                role="img"
                aria-label="Pontuações por domínio, disponíveis na tabela abaixo"
              >
                {[0, 1, 2, 3, 4].map((n) => (
                  <line
                    key={n}
                    x1="35"
                    x2="670"
                    y1={180 - n * 40}
                    y2={180 - n * 40}
                    stroke="#e2e9e7"
                  />
                ))}
                {['A', 'B', 'D'].map((d, i) => {
                  const points = group
                    .map(
                      (a, j) =>
                        `${35 + (j * 635) / (group.length - 1)},${180 - ((a.pontuacoes[d]?.total ?? 0) / Math.max(1, a.pontuacoes[d]?.maximo ?? 1)) * 160}`,
                    )
                    .join(' ');
                  return (
                    <polyline
                      key={d}
                      points={points}
                      fill="none"
                      stroke={['#115e59', '#5b7cad', '#a88445'][i]}
                      strokeWidth="3"
                    />
                  );
                })}
              </svg>
            )}
            <div className="evolution-table">
              <table>
                <caption className="sr-only">Pontuações por data e domínio</caption>
                <thead>
                  <tr>
                    <th>Data</th>
                    {['A', 'B', 'C', 'D'].map((d) => (
                      <th key={d}>{d}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {group.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <Link to={`/avaliacoes/${a.id}/resultado`}>{date(a.data)}</Link>
                      </td>
                      {['A', 'B', 'C', 'D'].map((d) => (
                        <td key={d}>
                          {a.pontuacoes[d]?.maximo
                            ? `${a.pontuacoes[d].total} / ${a.pontuacoes[d].maximo}`
                            : 'Contextual'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm" style={{ marginTop: 12 }}>
              A: comunicação · B: comportamentos · C: início · D: impacto
            </p>
          </div>
        );
      })}
    </div>
  );
}
export function ChildDetail() {
  const { id } = useParams();
  const navigate = useNavigate(),
    toast = useToast();
  const [tab, setTab] = useState('resumo'),
    [dialog, setDialog] = useState(''),
    [busy, setBusy] = useState(false);
  const { data: c, isLoading, error } = useData<Child>(`/criancas/${id}`);
  const { data: a } = useData<Assessment[]>(`/criancas/${id}/evolucao`);
  const { data: list } = useData<Assessment[]>(`/avaliacoes?crianca_id=${id}&pageSize=50`);
  const { data: consents } = useData<any[]>(`/criancas/${id}/consentimentos`);
  const { data: links } = useData<any[]>(`/criancas/${id}/responsaveis`, !!c?.permissoes.gerir);
  const { data: features } = useData<{ emailEnabled: boolean }>('/config/public');
  const [relation, setRelation] = useState('Educador');
  const refresh = () => queryClient.invalidateQueries();
  async function start() {
    setBusy(true);
    try {
      const a = await post('/avaliacoes', { crianca_id: id });
      navigate(`/avaliacoes/${a.id}/preencher`);
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (dialog === 'invite')
        await post(`/criancas/${id}/convites`, {
          email: f.email,
          tipo_relacao: relation,
          exportar: f.exportar === 'on',
        });
      else
        await post(`/criancas/${id}/consentimentos`, {
          representante: f.representante,
          representacao: f.representacao,
          aceite: f.aceite === 'on',
        });
      toast(dialog === 'invite' ? 'Convite preparado.' : 'Consentimento registado.');
      setDialog('');
      await refresh();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <DataState loading={isLoading} error={error}>
      {c && (
        <>
          <PageHeader
            eyebrow={`CRIANÇAS / ${c.codigo}`}
            title={c.nome.replace(' (fictício)', '')}
            description={`${ageLabel(c.idade_meses)} · ${c.escola || 'Escola não informada'}`}
            action={
              <Button icon="plus" loading={busy} onClick={start}>
                Nova avaliação
              </Button>
            }
          />
          <nav className="page-tabs" aria-label="Secções do perfil">
            {[
              ['resumo', 'Visão geral'],
              ['avaliacoes', 'Avaliações'],
              ['evolucao', 'Evolução'],
              ['acessos', 'Consentimento e acesso'],
            ].map(([v, l]) => (
              <button key={v} className={tab === v ? 'active' : ''} onClick={() => setTab(v)}>
                {l}
              </button>
            ))}
          </nav>
          {tab === 'resumo' && (
            <div className="split-grid">
              <div className="stack">
                <Card
                  title="Informações da criança"
                  action={
                    c.permissoes.gerir && (
                      <Button
                        variant="ghost"
                        icon="edit"
                        onClick={() => navigate(`/criancas/${id}/editar`)}
                      >
                        Editar
                      </Button>
                    )
                  }
                >
                  <div className="profile-info">
                    {[
                      ['Nascimento', date(c.data_nascimento)],
                      ['Idade', ageLabel(c.idade_meses)],
                      ['Código', c.codigo],
                      [
                        'Sexo',
                        c.sexo === 'masculino'
                          ? 'Masculino'
                          : c.sexo === 'feminino'
                            ? 'Feminino'
                            : 'Não informado',
                      ],
                      ['Escola', c.escola || 'Não informada'],
                      ['Classe', c.classe || 'Não informada'],
                    ].map(([label, value]) => (
                      <div key={label} className="info-item">
                        <small>{label}</small>
                        <span>{value}</span>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card title="Contexto familiar">
                  <p className="text-sm">{c.contexto_familiar || 'Ainda não foi registado.'}</p>
                </Card>
                <Card title="Historial clínico">
                  <p className="text-sm">{c.historial_clinico || 'Ainda não foi registado.'}</p>
                </Card>
              </div>
              <div className="stack">
                <Card title="O acompanhamento">
                  <div className="summary-list">
                    <div className="summary-row">
                      <span>Avaliações</span>
                      <strong>{c.avaliacoes_total}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Consentimento</span>
                      <Badge tone={c.consentimento_activo ? 'green' : 'amber'}>
                        {c.consentimento_activo ? 'Registado' : 'Por registar'}
                      </Badge>
                    </div>
                  </div>
                  <div className="divider" />
                  <p className="text-sm">
                    Consulte os registos anteriores para acompanhar o percurso ao longo do tempo.
                  </p>
                  <Button
                    className="full-width"
                    style={{ marginTop: 20 }}
                    variant="secondary"
                    icon="chart"
                    onClick={() => setTab('evolucao')}
                  >
                    Consultar evolução
                  </Button>
                </Card>
                <Alert>O acesso está limitado aos responsáveis e profissionais autorizados.</Alert>
              </div>
            </div>
          )}
          {tab === 'avaliacoes' && (
            <Card title="Histórico de avaliações">
              <DataTable rows={list ?? []} columns={assessmentColumns} />
            </Card>
          )}
          {tab === 'evolucao' && (
            <Card title="Evolução das respostas" description="Histórico de avaliações concluídas">
              <Evolution rows={a ?? []} />
            </Card>
          )}
          {tab === 'acessos' && (
            <div className="stack">
              <Card
                title="Consentimento informado"
                action={
                  c.permissoes.gerir && (
                    <Button variant="secondary" icon="plus" onClick={() => setDialog('consent')}>
                      Registar consentimento
                    </Button>
                  )
                }
              >
                {consents?.map((s) => (
                  <div className="review-item" key={s.id}>
                    <div className="inline">
                      <strong>{s.dados.representante}</strong>
                      <Badge tone={s.revogado_em ? 'amber' : 'green'}>
                        {s.revogado_em ? 'Revogado' : 'Activo'}
                      </Badge>
                    </div>
                    <p>{s.dados.representacao}</p>
                    <small>
                      {date(s.aceite_em)} · Versão {s.versao}
                    </small>
                    {!s.revogado_em && c.permissoes.gerir && (
                      <div style={{ marginTop: 12 }}>
                        <Button
                          variant="ghost"
                          onClick={async () => {
                            try {
                              await post(`/consentimentos/${s.id}/revogar`, {});
                              await refresh();
                              toast('Consentimento revogado. Novas análises ficam suspensas.');
                            } catch (e: any) {
                              toast(e.message, 'error');
                            }
                          }}
                        >
                          Revogar consentimento
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </Card>
              {c.permissoes.gerir && (
                <Card
                  title="Pessoas com acesso"
                  action={
                    <Button
                      disabled={!features?.emailEnabled}
                      title={
                        !features?.emailEnabled ? 'Convites por email desactivados' : undefined
                      }
                      icon="plus"
                      variant="secondary"
                      onClick={() => setDialog('invite')}
                    >
                      Convidar
                    </Button>
                  }
                >
                  <DataTable
                    rows={links ?? []}
                    columns={[
                      {
                        key: 'name',
                        label: 'PESSOA',
                        render: (l) => (
                          <div className="person">
                            <Avatar name={l.nome} />
                            <div>
                              {l.nome}
                              <p>{l.tipo_relacao}</p>
                            </div>
                          </div>
                        ),
                      },
                      {
                        key: 'permissions',
                        label: 'ACESSO',
                        render: (l) =>
                          l.gerir
                            ? 'Gestão e acompanhamento'
                            : l.exportar
                              ? 'Acompanhamento e relatórios'
                              : 'Acompanhamento',
                      },
                      {
                        key: 'action',
                        label: '',
                        render: (l) => (
                          <Button
                            variant="ghost"
                            onClick={async () => {
                              try {
                                await request(`/criancas/${id}/responsaveis/${l.utilizador_id}`, {
                                  method: 'DELETE',
                                });
                                await refresh();
                                toast('Acesso revogado.');
                              } catch (e: any) {
                                toast(e.message, 'error');
                              }
                            }}
                          >
                            Revogar
                          </Button>
                        ),
                      },
                    ]}
                  />
                </Card>
              )}
            </div>
          )}
          <Modal
            open={!!dialog}
            onClose={() => setDialog('')}
            title={dialog === 'invite' ? 'Convidar responsável' : 'Registar consentimento'}
          >
            <form onSubmit={submit} className="stack">
              {dialog === 'invite' ? (
                <>
                  <Field
                    name="email"
                    label="Email"
                    icon="mail"
                    type="email"
                    placeholder="Email da pessoa convidada"
                    required
                  />
                  <Combobox
                    label="Relação com a criança"
                    value={relation}
                    onChange={setRelation}
                    options={['Cuidador', 'Educador', 'Profissional de saúde'].map((v) => ({
                      value: v,
                      label: v,
                    }))}
                  />
                  <label className="checkbox-label">
                    <input type="checkbox" name="exportar" />
                    Permitir emissão de relatórios PDF
                  </label>
                </>
              ) : (
                <>
                  <Alert>
                    Registe a autorização explícita do representante legal para tratar os dados e
                    preparar avaliações e relatórios. Pode ser revogada neste ecrã.
                  </Alert>
                  <Field
                    label="Representante legal"
                    name="representante"
                    icon="user"
                    placeholder="Nome completo"
                    required
                  />
                  <Field
                    label="Evidência da autorização"
                    name="representacao"
                    icon="shield"
                    placeholder="Como foi recolhido o consentimento?"
                    minLength={5}
                    required
                  />
                  <label className="checkbox-label">
                    <input type="checkbox" name="aceite" required />O representante foi informado e
                    autorizou o tratamento.
                  </label>
                </>
              )}
              <Button type="submit" loading={busy}>
                Guardar
              </Button>
            </form>
          </Modal>
        </>
      )}
    </DataState>
  );
}
