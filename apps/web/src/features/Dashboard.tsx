import { Link, useNavigate } from 'react-router-dom';
import {
  PageHeader,
  Button,
  Card,
  Icon,
  DataTable,
  Avatar,
  Badge,
  type IconName,
} from '../../../../packages/ui/src';
import { useAuth, useData, DataState } from '../app/providers';
import { date } from '../lib/api';
import {
  stateLabels,
  type Assessment,
  classificationLabels,
} from '../../../../packages/contracts/src';
export const assessmentColumns = [
  {
    key: 'crianca',
    label: 'CRIANÇA',
    render: (a: Assessment) => (
      <div className="person">
        <Avatar name={a.crianca_nome ?? ''} small />
        <div>
          <strong>{a.crianca_nome?.replace(' (fictício)', '')}</strong>
          <p>{a.codigo}</p>
        </div>
      </div>
    ),
  },
  { key: 'data', label: 'DATA', render: (a: Assessment) => date(a.data) },
  {
    key: 'estado',
    label: 'ESTADO',
    render: (a: Assessment) => <Badge tone={a.estado}>{stateLabels[a.estado]}</Badge>,
  },
  {
    key: 'revisao',
    label: 'REVISÃO',
    render: (a: Assessment) =>
      a.resultado ? (
        <span className="text-sm muted">
          {a.resultado.concordancia_profissional === null ? 'Por rever' : 'Revista'}
        </span>
      ) : (
        <span className="muted">—</span>
      ),
  },
  {
    key: 'acao',
    label: '',
    render: (a: Assessment) => (
      <Link
        className="text-link"
        to={
          a.estado === 'rascunho'
            ? `/avaliacoes/${a.id}/preencher`
            : `/avaliacoes/${a.id}/resultado`
        }
      >
        Ver avaliação <Icon name="right" size={16} />
      </Link>
    ),
  },
];
export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: d, isLoading, error } = useData('/painel');
  return (
    <>
      <PageHeader
        eyebrow="O SEU ESPAÇO DE ACOMPANHAMENTO"
        title={`Olá, ${user?.nome.split(' ').slice(0, 2).join(' ')}.`}
        description="Um novo dia para acompanhar cada pequeno progresso."
        action={
          <Button icon="plus" onClick={() => navigate('/avaliacoes/nova')}>
            Nova avaliação
          </Button>
        }
      />
      <DataState loading={isLoading} error={error}>
        {d && (
          <>
            <section className="hero">
              <div>
                <div className="eyebrow">CUIDADO QUE COMEÇA COM COMPREENSÃO</div>
                <h2>
                  Cada criança tem o seu ritmo.
                  <br />
                  Vamos acompanhar o seu caminho.
                </h2>
                <p>
                  Reúna observações, consulte o histórico e transforme informação em acompanhamento
                  mais próximo.
                </p>
                <Button variant="secondary" icon="child" onClick={() => navigate('/criancas')}>
                  Ver as minhas crianças <Icon name="right" size={16} />
                </Button>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="art-paper">
                  <Icon name="activity" />
                  <i />
                  <i />
                  <div className="art-chart">
                    {[17, 25, 22, 36, 45].map((v, i) => (
                      <i key={i} style={{ height: v }} />
                    ))}
                  </div>
                </div>
                <span className="hero-float">
                  <Icon name="heart" size={25} />
                </span>
                <span className="hero-float second">
                  <Icon name="check" size={24} />
                </span>
              </div>
            </section>
            <div className="stats-grid">
              {(
                [
                  {
                    label: 'Crianças acompanhadas',
                    value: d.criancas,
                    icon: 'child',
                    note: 'No seu âmbito de acesso',
                  },
                  {
                    label: 'Avaliações concluídas',
                    value: d.concluidas,
                    icon: 'activity',
                    note: 'Registos no histórico',
                  },
                  {
                    label: 'Avaliações em rascunho',
                    value: d.rascunhos,
                    icon: 'edit',
                    note: 'Pode continuar a preencher',
                  },
                  {
                    label: 'A aguardar revisão',
                    value: d.revisoes_pendentes,
                    icon: 'check',
                    note: 'Resultados por rever',
                  },
                ] as { label: string; value: number; icon: IconName; note: string }[]
              ).map((s) => (
                <div className="stat-card" key={s.label}>
                  <div className="stat-top">
                    <span>{s.label}</span>
                    <div className="stat-icon">
                      <Icon name={s.icon} />
                    </div>
                  </div>
                  <div className="stat-number">{String(s.value).padStart(2, '0')}</div>
                  <p>{s.note}</p>
                </div>
              ))}
            </div>
            <div className="dashboard-grid">
              <Card
                title="Actividade de avaliações"
                description="Registos criados nos últimos seis meses"
                action={<Badge>6 meses</Badge>}
              >
                <div
                  className="chart-bars"
                  role="img"
                  aria-label={d.actividade
                    .map((m: any) => `${m.label}: ${m.total} avaliações`)
                    .join('; ')}
                >
                  {d.actividade.map((m: any, i: number) => (
                    <div className="chart-bar-group" key={i}>
                      <strong>{m.total}</strong>
                      <div
                        className="chart-bar"
                        style={{
                          height: `${Math.max(2, (m.total / Math.max(1, ...d.actividade.map((x: any) => x.total))) * 120)}px`,
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="chart-labels">
                  {d.actividade.map((m: any, i: number) => (
                    <span key={i}>{m.label}</span>
                  ))}
                </div>
                <div className="chart-footer">
                  <i />
                  Avaliações registadas
                </div>
              </Card>
              <Card
                title="Crianças por faixa etária"
                description="Idade actual das crianças acompanhadas"
              >
                <div className="summary-list">
                  {d.faixas.map((g: any) => (
                    <div key={g.label}>
                      <div className="summary-row">
                        <span>{g.label}</span>
                        <strong>{g.total} crianças</strong>
                      </div>
                      <div className="progress-track">
                        <div style={{ width: `${(g.total / Math.max(1, d.criancas)) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="chart-footer">
                  <Icon name="info" size={15} />
                  Faixa de avaliação: 5 a 10 anos
                </div>
              </Card>
              <Card
                className="recent-card"
                title="Avaliações recentes"
                description="Os últimos registos de acompanhamento"
                action={
                  <Link to="/avaliacoes" className="text-link">
                    Ver todas <Icon name="right" size={15} />
                  </Link>
                }
              >
                <DataTable
                  caption="Avaliações recentes"
                  columns={assessmentColumns}
                  rows={d.recentes}
                />
              </Card>
            </div>
            <div className="dashboard-note">
              <Icon name="shield" size={16} />O TEA ASSIST apoia a avaliação. As decisões clínicas
              cabem aos profissionais especializados.
            </div>
          </>
        )}
      </DataState>
    </>
  );
}
