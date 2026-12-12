import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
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
  PageHeader,
  SectionHeading,
  TextArea,
} from '../../../../packages/ui/src';
import { type Child, ageLabel, childSchema } from '../../../../packages/contracts/src';
import { request, post, patch, date } from '../lib/api';
import { DataState, useData, useToast, queryClient } from '../app/providers';
export function Children() {
  const navigate = useNavigate();
  const [query, setQuery] = useState(''),
    [search, setSearch] = useState(''),
    [age, setAge] = useState('todos'),
    [sort, setSort] = useState('recentes'),
    [page, setPage] = useState(1),
    [size, setSize] = useState(10);
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);
  const { data, isLoading, error } = useQuery({
    queryKey: ['children', search, age, sort, page, size],
    queryFn: ({ signal }) =>
      request<{ data: Child[]; meta: { total: number } }>('/criancas/pesquisa', {
        method: 'POST',
        body: { query: search, age, sort, page, pageSize: size },
        signal,
      }),
  });
  return (
    <>
      <PageHeader
        eyebrow="ACOMPANHAMENTO"
        title="As minhas crianças"
        description="Um espaço para conhecer e acompanhar cada percurso."
        action={
          <Button icon="plus" onClick={() => navigate('/criancas/nova')}>
            Registar criança
          </Button>
        }
      />
      <Card>
        <div className="toolbar">
          <Field
            label="Pesquisar crianças"
            icon="search"
            placeholder="Pesquisar por nome ou código…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Combobox
            label="Faixa etária"
            value={age}
            onChange={(v) => {
              setAge(v);
              setPage(1);
            }}
            options={[
              { value: 'todos', label: 'Todas as idades' },
              { value: '5-6', label: '5–6 anos' },
              { value: '7-8', label: '7–8 anos' },
              { value: '9-10', label: '9–10 anos' },
            ]}
          />
          <Combobox
            label="Ordenar por"
            value={sort}
            onChange={(v) => {
              setSort(v);
              setPage(1);
            }}
            options={[
              { value: 'recentes', label: 'Mais recentes' },
              { value: 'nome', label: 'Nome da criança' },
            ]}
          />
        </div>
        <DataState loading={isLoading} error={error}>
          <DataTable
            rows={data?.data ?? []}
            caption="Crianças acompanhadas"
            columns={[
              {
                key: 'nome',
                label: 'CRIANÇA',
                render: (c) => (
                  <div className="person">
                    <Avatar name={c.nome} />
                    <div>
                      <Link to={`/criancas/${c.id}`}>
                        <strong>{c.nome.replace(' (fictício)', '')}</strong>
                      </Link>
                      <p>{c.codigo}</p>
                    </div>
                  </div>
                ),
              },
              { key: 'idade', label: 'IDADE', render: (c) => ageLabel(c.idade_meses) },
              {
                key: 'escola',
                label: 'SITUAÇÃO ESCOLAR',
                render: (c) => (
                  <div>
                    {c.escola || 'Não informada'}
                    <p>{c.classe}</p>
                  </div>
                ),
              },
              {
                key: 'estado',
                label: 'CONSENTIMENTO',
                render: (c) => (
                  <Badge tone={c.consentimento_activo ? 'green' : 'amber'}>
                    {c.consentimento_activo ? 'Registado' : 'Por registar'}
                  </Badge>
                ),
              },
              {
                key: 'acao',
                label: '',
                render: (c) => (
                  <Link to={`/criancas/${c.id}`} className="text-link">
                    Ver perfil <Icon name="right" size={16} />
                  </Link>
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
            empty={
              <EmptyState
                icon="child"
                title={search ? 'Nenhuma criança encontrada' : 'Vamos começar um acompanhamento?'}
                description={
                  search
                    ? 'Experimente pesquisar outro nome ou limpar os filtros.'
                    : 'Registe uma criança para organizar as suas avaliações.'
                }
                action={
                  <Button icon="plus" onClick={() => navigate('/criancas/nova')}>
                    Registar criança
                  </Button>
                }
              />
            }
          />
        </DataState>
      </Card>
    </>
  );
}
const defaults = {
  nome: '',
  data_nascimento: '',
  sexo: 'nao_informado',
  escola: '',
  classe: '',
  contexto_familiar: '',
  historial_clinico: '',
};
export function ChildForm() {
  const { id } = useParams();
  const navigate = useNavigate(),
    toast = useToast();
  const { data, isLoading, error } = useData<Child>(`/criancas/${id}`, !!id);
  const [form, setForm] = useState(defaults),
    [busy, setBusy] = useState(false),
    [issue, setIssue] = useState('');
  useEffect(() => {
    if (data)
      setForm(
        Object.fromEntries(
          Object.keys(defaults).map((k) => [k, (data as any)[k]]),
        ) as typeof defaults,
      );
  }, [data]);
  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setIssue('');
    try {
      const values = childSchema.parse(form);
      const extra = Object.fromEntries(new FormData(e.currentTarget));
      const result = id
        ? await patch(`/criancas/${id}`, values)
        : await post('/criancas', {
            ...values,
            representante: extra.representante,
            representacao: extra.representacao,
            consentimento: extra.consentimento === 'on',
          });
      await queryClient.invalidateQueries();
      toast('Dados da criança guardados.');
      navigate(`/criancas/${result.id}`);
    } catch (e: any) {
      setIssue(e.issues?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="form-page">
      <PageHeader
        eyebrow="CRIANÇAS"
        title={id ? 'Editar criança' : 'Um novo acompanhamento'}
        description="Reúna os dados essenciais da criança e do seu contexto."
      />
      <DataState loading={!!id && isLoading} error={error}>
        <form onSubmit={submit} className="stack">
          {issue && <Alert tone="error">{issue}</Alert>}
          <Card>
            <SectionHeading
              number="01"
              title="Conhecer a criança"
              description="Os dados de identificação ficam protegidos no sistema."
            />
            <div className="form-grid">
              <Field
                className="span-2"
                label="Nome completo"
                icon="child"
                placeholder="Escreva o nome da criança"
                value={form.nome}
                onChange={(e) => set('nome', e.target.value)}
                required
                maxLength={150}
              />
              <Field
                label="Data de nascimento"
                icon="calendar"
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={form.data_nascimento}
                onChange={(e) => set('data_nascimento', e.target.value)}
                required
                hint="A idade é calculada automaticamente."
              />
              <Combobox
                label="Sexo registado"
                value={form.sexo}
                onChange={(v) => set('sexo', v)}
                options={[
                  { value: 'masculino', label: 'Masculino' },
                  { value: 'feminino', label: 'Feminino' },
                  { value: 'nao_informado', label: 'Não informado' },
                ]}
              />
            </div>
          </Card>
          <Card>
            <SectionHeading
              number="02"
              title="Escola e contexto"
              description="Informação que ajuda a compreender o quotidiano."
            />
            <div className="form-grid">
              <Field
                label="Escola"
                icon="school"
                placeholder="Nome da escola, se aplicável"
                value={form.escola}
                onChange={(e) => set('escola', e.target.value)}
                maxLength={150}
              />
              <Combobox
                label="Classe"
                value={form.classe}
                onChange={(v) => set('classe', v)}
                options={[
                  { value: '', label: 'Não informada' },
                  { value: 'Iniciação', label: 'Iniciação' },
                  ...[1, 2, 3, 4, 5, 6].map((n) => ({
                    value: `${n}.ª classe`,
                    label: `${n}.ª classe`,
                  })),
                  { value: 'Não frequenta', label: 'Não frequenta a escola' },
                ]}
              />
              <TextArea
                className="span-2"
                label="Contexto familiar"
                placeholder="Descreva aspectos relevantes do contexto familiar"
                value={form.contexto_familiar}
                onChange={(e) => set('contexto_familiar', e.target.value)}
                hint="Inclua apenas informação necessária ao acompanhamento."
              />
              <TextArea
                className="span-2"
                label="Historial clínico"
                placeholder="Informações clínicas relevantes, quando conhecidas"
                value={form.historial_clinico}
                onChange={(e) => set('historial_clinico', e.target.value)}
                hint="Não inclua identificadores de outras pessoas."
              />
            </div>
          </Card>
          {!id && (
            <Card>
              <SectionHeading
                number="03"
                title="Representação e consentimento"
                description="O representante legal deve conhecer e autorizar o tratamento."
              />
              <div className="stack">
                <Alert>
                  Os dados serão utilizados para organizar avaliações, histórico e relatórios. A
                  análise real envolve envio de dados minimizados ao fornecedor de IA configurado. O
                  consentimento pode ser revogado no perfil. No ambiente de demonstração, utilize
                  apenas dados fictícios.
                </Alert>
                <Field
                  label="Representante legal"
                  name="representante"
                  icon="user"
                  placeholder="Nome do representante"
                  required
                  maxLength={150}
                />
                <Field
                  label="Relação e evidência da autorização"
                  name="representacao"
                  icon="shield"
                  placeholder="Ex.: mãe, consentimento recolhido na presença do representante"
                  required
                  minLength={5}
                  maxLength={300}
                />
                <label className="checkbox-label">
                  <input name="consentimento" type="checkbox" required />
                  <span>
                    Confirmo que o representante legal recebeu informação e autorizou o tratamento
                    para esta finalidade.
                  </span>
                </label>
              </div>
            </Card>
          )}
          <div className="form-actions">
            <Button
              variant="secondary"
              onClick={() => navigate(id ? `/criancas/${id}` : '/criancas')}
            >
              Cancelar
            </Button>
            <Button type="submit" icon="check" loading={busy}>
              Guardar criança
            </Button>
          </div>
        </form>
      </DataState>
    </div>
  );
}
