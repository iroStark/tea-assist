import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Combobox,
  DataTable,
  Modal,
  PageHeader,
  TextArea,
} from '../../../../packages/ui/src';
import { useAuth, useData, DataState, useToast, queryClient } from '../app/providers';
import { patch, date, request } from '../lib/api';
import { roleLabels } from '../../../../packages/contracts/src';
export function Admin() {
  const { user } = useAuth(),
    toast = useToast();
  const [tab, setTab] = useState('contas'),
    [usersPage, setUsersPage] = useState(1),
    [usersSize, setUsersSize] = useState(10),
    [feedbackPage, setFeedbackPage] = useState(1),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState<any>(null),
    [state, setState] = useState('em_tratamento');
  const {
    data: usersResponse,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['users', usersPage, usersSize],
    queryFn: () =>
      request<{ data: any[]; meta: { total: number } }>(
        `/admin/utilizadores?page=${usersPage}&pageSize=${usersSize}`,
      ),
    enabled: user?.perfil === 'administrador',
  });
  const { data: feedback } = useQuery({
    queryKey: ['feedback', feedbackPage],
    queryFn: () =>
      request<{ data: any[]; meta: { total: number } }>(
        `/admin/feedback?page=${feedbackPage}&pageSize=10`,
      ),
    enabled: tab === 'feedback',
  });
  const { data: logs } = useData<any[]>(`/admin/logs?page=${page}`, tab === 'auditoria');
  const { data: config } = useData<any>('/admin/configuracao', tab === 'configuracao');
  const { data: requests } = useData<any[]>('/admin/pedidos-dados', tab === 'pedidos');
  if (user?.perfil !== 'administrador') return <Navigate to="/inicio" />;
  return (
    <>
      <PageHeader
        eyebrow="GESTÃO DO SISTEMA"
        title="Administração"
        description="Contas, rastreabilidade e estado das integrações."
      />
      <nav className="page-tabs">
        {[
          ['contas', 'Utilizadores'],
          ['auditoria', 'Auditoria'],
          ['pedidos', 'Pedidos de dados'],
          ['configuracao', 'Configuração'],
          ['feedback', 'Feedback'],
        ].map(([v, l]) => (
          <button key={v} className={tab === v ? 'active' : ''} onClick={() => setTab(v)}>
            {l}
          </button>
        ))}
      </nav>
      {tab === 'contas' && (
        <Card>
          <DataState loading={isLoading} error={error}>
            <DataTable
              rows={usersResponse?.data ?? []}
              pagination={{
                page: usersPage,
                size: usersSize,
                total: usersResponse?.meta.total ?? 0,
                onPage: setUsersPage,
                onSize: (n) => {
                  setUsersSize(n);
                  setUsersPage(1);
                },
              }}
              columns={[
                {
                  key: 'name',
                  label: 'UTILIZADOR',
                  render: (u) => (
                    <div>
                      <strong>{u.nome}</strong>
                      <p>{u.email}</p>
                    </div>
                  ),
                },
                { key: 'role', label: 'PERFIL', render: (u) => roleLabels[u.perfil] },
                {
                  key: 'state',
                  label: 'ESTADO',
                  render: (u) => (
                    <Badge tone={u.estado === 'activo' ? 'green' : 'amber'}>{u.estado}</Badge>
                  ),
                },
                {
                  key: 'action',
                  label: 'GESTÃO',
                  render: (u) =>
                    u.id === user.id ? (
                      <span className="text-sm muted">A sua conta</span>
                    ) : (
                      <div className="inline">
                        <Button
                          variant="ghost"
                          onClick={async () => {
                            try {
                              await patch(`/admin/utilizadores/${u.id}`, {
                                estado: u.estado === 'activo' ? 'bloqueado' : 'activo',
                              });
                              await queryClient.invalidateQueries();
                              toast('Estado actualizado.');
                            } catch (e: any) {
                              toast(e.message, 'error');
                            }
                          }}
                        >
                          {u.estado === 'activo' ? 'Bloquear' : 'Verificar e activar'}
                        </Button>
                      </div>
                    ),
                },
              ]}
            />
          </DataState>
        </Card>
      )}
      {tab === 'auditoria' && (
        <Card title="Acções registadas" description="Os logs não incluem narrativas clínicas.">
          <DataTable
            rows={logs ?? []}
            columns={[
              {
                key: 'date',
                label: 'DATA',
                render: (l) => new Date(l.data_hora).toLocaleString('pt-AO'),
              },
              { key: 'action', label: 'ACÇÃO', render: (l) => l.accao },
              {
                key: 'resource',
                label: 'RECURSO',
                render: (l) => <span className="text-sm">{l.recurso_id?.slice(0, 8) || '—'}</span>,
              },
              {
                key: 'actor',
                label: 'UTILIZADOR',
                render: (l) => l.utilizador_id?.slice(0, 8) || 'Sistema',
              },
            ]}
          />
          <div className="form-actions">
            <Button variant="secondary" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              Anterior
            </Button>
            <span>{page}</span>
            <Button
              variant="secondary"
              disabled={!logs || logs.length < 50}
              onClick={() => setPage((p) => p + 1)}
            >
              Seguinte
            </Button>
          </div>
        </Card>
      )}
      {tab === 'feedback' && (
        <Card title="Mensagens dos utilizadores">
          <DataTable
            rows={feedback?.data ?? []}
            columns={[
              { key: 'category', label: 'CATEGORIA', render: (r) => r.categoria },
              {
                key: 'message',
                label: 'MENSAGEM',
                render: (r) => <span style={{ overflowWrap: 'anywhere' }}>{r.mensagem}</span>,
              },
              { key: 'date', label: 'DATA', render: (r) => date(r.criado_em) },
              {
                key: 'state',
                label: 'ESTADO',
                render: (r) => (
                  <Combobox
                    label="Tratamento da mensagem"
                    value={r.estado}
                    options={['pendente', 'em_tratamento', 'concluido'].map((value) => ({
                      value,
                      label: value.replaceAll('_', ' '),
                    }))}
                    onChange={async (estado) => {
                      try {
                        await patch(`/admin/feedback/${r.id}`, { estado });
                        await queryClient.invalidateQueries({ queryKey: ['feedback'] });
                        toast('Estado actualizado.');
                      } catch (e: any) {
                        toast(e.message, 'error');
                      }
                    }}
                  />
                ),
              },
            ]}
          />
          <div className="form-actions">
            <Button
              variant="secondary"
              disabled={feedbackPage === 1}
              onClick={() => setFeedbackPage((p) => p - 1)}
            >
              Anterior
            </Button>
            <span>{feedbackPage}</span>
            <Button
              variant="secondary"
              disabled={feedbackPage * 10 >= (feedback?.meta.total ?? 0)}
              onClick={() => setFeedbackPage((p) => p + 1)}
            >
              Seguinte
            </Button>
          </div>
        </Card>
      )}
      {tab === 'configuracao' && (
        <div className="stack">
          <Alert>
            As chaves e os modelos são configurados no servidor. Segredos nunca são apresentados
            nesta página.
          </Alert>
          <Card title="Estado operacional">
            <div className="profile-info">
              {config &&
                Object.entries(config).map(([key, value]) => (
                  <div key={key} className="info-item">
                    <small>{key.replaceAll('_', ' ')}</small>
                    <span>
                      {typeof value === 'boolean'
                        ? value
                          ? 'Configurado'
                          : 'Por configurar'
                        : String(value)}
                    </span>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      )}
      {tab === 'pedidos' && (
        <Card title="Pedidos sobre dados pessoais">
          <DataTable
            rows={requests ?? []}
            columns={[
              { key: 'type', label: 'TIPO', render: (r) => r.tipo },
              {
                key: 'text',
                label: 'PEDIDO',
                render: (r) => <span style={{ overflowWrap: 'anywhere' }}>{r.mensagem}</span>,
              },
              { key: 'state', label: 'ESTADO', render: (r) => <Badge>{r.estado}</Badge> },
              {
                key: 'action',
                label: '',
                render: (r) => (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setSelected(r);
                      setState(r.estado);
                    }}
                  >
                    Tratar pedido
                  </Button>
                ),
              },
            ]}
          />
        </Card>
      )}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Tratamento do pedido">
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await patch(`/admin/pedidos-dados/${selected.id}`, {
                estado: state,
                resposta: new FormData(e.currentTarget).get('resposta'),
              });
              await queryClient.invalidateQueries();
              setSelected(null);
              toast('Resposta registada.');
            } catch (e: any) {
              toast(e.message, 'error');
            }
          }}
        >
          <Alert>
            Marque como concluído apenas depois de executar e verificar as operações necessárias. A
            alteração de estado não elimina dados automaticamente.
          </Alert>
          <Combobox
            label="Estado"
            value={state}
            onChange={setState}
            options={['pendente', 'em_tratamento', 'concluido'].map((v) => ({
              value: v,
              label: v.replaceAll('_', ' '),
            }))}
          />
          <TextArea
            label="Resposta e operações efectuadas"
            name="resposta"
            placeholder="Descreva o tratamento efectivamente realizado"
            defaultValue={selected?.resposta}
            required
            minLength={5}
          />
          <Button type="submit">Guardar resposta</Button>
        </form>
      </Modal>
    </>
  );
}
