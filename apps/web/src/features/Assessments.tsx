import { ChildSelect } from '../lib/ChildSelect';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Combobox, DataTable, PageHeader } from '../../../../packages/ui/src';
import { useData, DataState, useToast } from '../app/providers';
import {
  type Assessment,
  type Child,
  ageLabel,
  stateLabels,
} from '../../../../packages/contracts/src';
import { post, request } from '../lib/api';
import { useQuery } from '@tanstack/react-query';
import { assessmentColumns } from './Dashboard';
export function Assessments({ reviews = false }: { reviews?: boolean }) {
  const navigate = useNavigate();
  const [state, setState] = useState(reviews ? 'concluida' : 'todos'),
    [page, setPage] = useState(1),
    [size, setSize] = useState(10);
  const { data, isLoading, error } = useQuery({
    queryKey: ['assessments', state, page, size, reviews],
    queryFn: () =>
      request<{ data: Assessment[]; meta: { total: number } }>(
        `/avaliacoes?estado=${state}&page=${page}&pageSize=${size}`,
      ),
  });
  return (
    <>
      <PageHeader
        eyebrow={reviews ? 'SUPERVISÃO HUMANA' : 'AVALIAÇÃO E ACOMPANHAMENTO'}
        title={reviews ? 'Revisão profissional' : 'Avaliações'}
        description={
          reviews
            ? 'Consulte a fundamentação e registe a sua apreciação.'
            : 'Observações organizadas em cada etapa do desenvolvimento.'
        }
        action={
          !reviews && (
            <Button icon="plus" onClick={() => navigate('/avaliacoes/nova')}>
              Nova avaliação
            </Button>
          )
        }
      />
      <Card>
        <div className="toolbar">
          <Combobox
            label="Estado da avaliação"
            value={state}
            onChange={(v) => {
              setState(v);
              setPage(1);
            }}
            options={[
              { value: 'todos', label: 'Todos os estados' },
              ...Object.entries(stateLabels)
                .filter(([k]) =>
                  ['rascunho', 'em_fila', 'em_analise', 'concluida', 'falhou'].includes(k),
                )
                .map(([value, label]) => ({ value, label })),
            ]}
          />
        </div>
        <DataState loading={isLoading} error={error}>
          <DataTable
            rows={data?.data ?? []}
            columns={assessmentColumns}
            pagination={{
              page,
              size,
              total: data?.meta.total ?? 0,
              onPage: setPage,
              onSize: (n) => {
                setSize(n);
                setPage(1);
              },
            }}
          />
        </DataState>
      </Card>
    </>
  );
}
export function NewAssessment() {
  const { data: protocol } = useData<{ status: string }>('/questionarios/activo');
  const [child, setChild] = useState(''),
    [busy, setBusy] = useState(false);
  const navigate = useNavigate(),
    toast = useToast();
  const { data: c, isLoading, error } = useData<Child>(`/criancas/${child}`, !!child);
  return (
    <div className="form-page">
      <PageHeader
        eyebrow="NOVA AVALIAÇÃO"
        title="Vamos começar pela criança"
        description="Seleccione o perfil que pretende acompanhar."
      />
      <DataState loading={false} error={error}>
        <Card title="Quem vamos avaliar?">
          <div className="stack">
            <ChildSelect value={child} onChange={setChild} />
            {c && (
              <Alert tone={c.consentimento_activo ? 'info' : 'warning'}>
                {c.consentimento_activo
                  ? 'Consentimento registado. Pode preparar uma nova avaliação.'
                  : 'Registe o consentimento no perfil da criança antes de continuar.'}
              </Alert>
            )}
            {protocol?.status !== 'revisto' && (
              <Alert tone="warning">
                O questionário é uma adaptação académica. Os itens e regras aguardam revisão antes
                de utilização clínica.
              </Alert>
            )}
            <div className="form-actions">
              <Button variant="secondary" onClick={() => navigate('/avaliacoes')}>
                Cancelar
              </Button>
              <Button
                icon="right"
                disabled={!child || !c?.consentimento_activo}
                loading={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const a = await post('/avaliacoes', { crianca_id: child });
                    navigate(`/avaliacoes/${a.id}/preencher`);
                  } catch (e: any) {
                    toast(e.message, 'error');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Iniciar avaliação
              </Button>
            </div>
          </div>
        </Card>
      </DataState>
    </div>
  );
}
