import { ChildSelect } from '../lib/ChildSelect';
import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Badge,
  Button,
  Card,
  Combobox,
  DataTable,
  Modal,
  PageHeader,
} from '../../../../packages/ui/src';
import { type Child, type Assessment } from '../../../../packages/contracts/src';
import { useData, DataState, useToast, queryClient } from '../app/providers';
import { post, request, date, downloadPDF } from '../lib/api';
export function Reports() {
  const [params] = useSearchParams();
  const toast = useToast();
  const [open, setOpen] = useState(!!params.get('crianca')),
    [child, setChild] = useState(params.get('crianca') ?? ''),
    [purpose, setPurpose] = useState('clinico'),
    [selected, setSelected] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState(1),
    [size, setSize] = useState(10);
  const { data: assessments } = useData<Assessment[]>(`/criancas/${child}/evolucao`, !!child);
  const { data, isLoading, error } = useQuery({
    queryKey: ['reports', page, size],
    queryFn: () =>
      request<{ data: any[]; meta: { total: number } }>(
        `/relatorios?page=${page}&pageSize=${size}`,
      ),
    refetchInterval: (q) => (q.state.data?.data.some((r) => r.estado === 'em_fila') ? 2000 : false),
  });
  useEffect(() => setSelected([]), [child]);
  async function generate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await post('/relatorios', {
        crianca_id: child,
        avaliacao_ids: selected,
        finalidade: purpose,
      });
      setOpen(false);
      setSelected([]);
      await queryClient.invalidateQueries();
      toast('Relatório em preparação. Ficará disponível nesta lista.');
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="DOCUMENTAR O ACOMPANHAMENTO"
        title="Relatórios"
        description="Reúna avaliações e evolução num documento para partilhar com quem acompanha a criança."
        action={
          <Button icon="plus" onClick={() => setOpen(true)}>
            Novo relatório
          </Button>
        }
      />
      <Card
        title="Relatórios emitidos"
        description="O download está disponível apenas a utilizadores autorizados."
      >
        <DataState loading={isLoading} error={error}>
          <DataTable
            rows={data?.data ?? []}
            columns={[
              {
                key: 'child',
                label: 'CRIANÇA',
                render: (r) => <strong>{r.crianca_nome?.replace(' (fictício)', '')}</strong>,
              },
              {
                key: 'purpose',
                label: 'FINALIDADE',
                render: (r) =>
                  ({ clinico: 'Clínica', escolar: 'Escolar', familiar: 'Familiar' })[
                    r.finalidade as 'clinico'
                  ],
              },
              { key: 'date', label: 'EMISSÃO', render: (r) => date(r.data_emissao) },
              {
                key: 'status',
                label: 'ESTADO',
                render: (r) => (
                  <Badge tone={r.estado}>
                    {r.estado === 'concluida'
                      ? 'Disponível'
                      : r.estado === 'falhou'
                        ? 'Falhou'
                        : 'A preparar'}
                  </Badge>
                ),
              },
              {
                key: 'action',
                label: 'DOCUMENTO',
                render: (r) =>
                  r.estado === 'concluida' ? (
                    <Button
                      variant="ghost"
                      icon="download"
                      onClick={() => void downloadPDF(r.id).catch((e) => toast(e.message, 'error'))}
                    >
                      Descarregar PDF
                    </Button>
                  ) : (
                    <span className="text-sm muted">{r.erro ?? 'Aguarde a conclusão'}</span>
                  ),
              },
            ]}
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
      <Modal open={open} onClose={() => setOpen(false)} title="Preparar relatório">
        <form onSubmit={generate} className="stack">
          <ChildSelect value={child} onChange={setChild} exportOnly />
          <Combobox
            label="Finalidade"
            value={purpose}
            onChange={setPurpose}
            options={[
              { value: 'clinico', label: 'Acompanhamento clínico' },
              { value: 'escolar', label: 'Contexto escolar' },
              { value: 'familiar', label: 'Acompanhamento familiar' },
            ]}
            hint="O conteúdo é adaptado à finalidade, com informação mínima."
          />
          <div>
            <h3 style={{ marginBottom: 14 }}>Avaliações a incluir</h3>
            {!assessments?.length ? (
              <p className="text-sm">Seleccione uma criança com avaliações concluídas.</p>
            ) : (
              <div className="stack">
                {assessments.map((a) => (
                  <label className="checkbox-label" key={a.id}>
                    <input
                      type="checkbox"
                      checked={selected.includes(a.id)}
                      onChange={(e) =>
                        setSelected((s) =>
                          e.target.checked ? [...s, a.id] : s.filter((id) => id !== a.id),
                        )
                      }
                    />
                    <span>
                      {date(a.data)} <small className="muted">· {a.versao_questionario}</small>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <Alert>
            O PDF fica associado às avaliações seleccionadas. Revisões posteriores requerem uma nova
            emissão.
          </Alert>
          <Button
            type="submit"
            icon="file"
            loading={busy}
            disabled={!child || selected.length === 0}
          >
            Gerar relatório PDF
          </Button>
        </form>
      </Modal>
    </>
  );
}
