import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
import {
  type Assessment,
  domains,
  frequencies,
  ageLabel,
} from '../../../../packages/contracts/src';
import { type Question, validateAnswers } from '../../../../packages/assessment-config/src';
import { useAuth, useData, DataState, useToast, queryClient } from '../app/providers';
import { patch, request } from '../lib/api';
import { reviewAnswer, visibleQuestions } from './assessment-review';
const steps = [
  'Criança',
  'Comunicação',
  'Comportamentos',
  'Desenvolvimento',
  'Impacto',
  'Observações',
  'Revisão',
  'Resultado',
];
export function AssessmentForm() {
  const { user } = useAuth();
  const { data: features } = useData<{ realAnalysis: boolean }>('/config/public');
  const { id } = useParams();
  const navigate = useNavigate(),
    toast = useToast();
  const { data: a, isLoading, error } = useData<Assessment>(`/avaliacoes/${id}`);
  const { data: protocol } = useData<{ version: string; status: string; questions: Question[] }>(
    '/questionarios/activo',
  );
  const [answers, setAnswers] = useState<Record<string, number | string | null>>({}),
    [notes, setNotes] = useState(''),
    [step, setStep] = useState(0),
    [status, setStatus] = useState('Guardado'),
    [issue, setIssue] = useState(''),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false);
  const revision = useRef(0),
    initialised = useRef(''),
    saved = useRef(''),
    queue = useRef<Promise<unknown>>(Promise.resolve()),
    latest = useRef({ answers, notes });
  latest.current = { answers, notes };
  useEffect(() => {
    if (a && initialised.current !== a.id) {
      if (a.estado !== 'rascunho') {
        navigate(`/avaliacoes/${a.id}/resultado`, { replace: true });
        return;
      }
      initialised.current = a.id;
      setAnswers(a.respostas);
      setNotes(a.observacoes);
      revision.current = a.revisao;
      saved.current = JSON.stringify({ answers: a.respostas, notes: a.observacoes });
      setReady(true);
    }
  }, [a, navigate]);
  function save() {
    const snapshot = { ...latest.current };
    const serial = JSON.stringify(snapshot);
    const task = queue.current
      .catch(() => {})
      .then(async () => {
        if (serial === saved.current) return;
        setStatus('A guardar…');
        const updated = await patch<Assessment>(`/avaliacoes/${id}`, {
          respostas: snapshot.answers,
          observacoes: snapshot.notes,
          revisao: revision.current,
        });
        revision.current = updated.revisao;
        saved.current = serial;
        setStatus(
          JSON.stringify(latest.current) === serial ? 'Guardado' : 'Alterações por guardar',
        );
        setIssue('');
      });
    queue.current = task;
    return task.catch((e: any) => {
      setStatus('Alterações por guardar');
      setIssue(e.message);
      throw e;
    });
  }
  useEffect(() => {
    if (!ready) return;
    if (JSON.stringify({ answers, notes }) === saved.current) return;
    setStatus('Alterações por guardar');
    const t = setTimeout(() => {
      void save().catch(() => {});
    }, 1000);
    return () => clearTimeout(t);
  }, [answers, notes, ready]);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (JSON.stringify(latest.current) !== saved.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const online = () => {
      if (initialised.current) void save().catch(() => {});
    };
    window.addEventListener('beforeunload', handler);
    window.addEventListener('online', online);
    return () => {
      window.removeEventListener('beforeunload', handler);
      window.removeEventListener('online', online);
      if (initialised.current && JSON.stringify(latest.current) !== saved.current)
        void save().catch(() => {});
    };
  }, [id]);
  async function move(next: number) {
    setBusy(true);
    try {
      await save();
      setStep(next);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    setBusy(true);
    try {
      await save();
      const r = await request(`/avaliacoes/${id}/analisar`, {
        method: 'POST',
        body: {},
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      });
      await queryClient.invalidateQueries();
      navigate(`/avaliacoes/${id}/resultado`);
    } catch (e: any) {
      setIssue(e.message);
    } finally {
      setBusy(false);
    }
  }
  const displayStatus =
    ready && JSON.stringify({ answers, notes }) !== saved.current && status === 'Guardado'
      ? 'Alterações por guardar'
      : status;
  const domain = ['', 'A', 'B', 'C', 'D'][step] as keyof typeof domains;
  const questions = protocol?.questions ?? [];
  const canAppraise = user?.perfil === 'profissional' && user?.estado === 'activo';
  const formQuestions = visibleQuestions(questions, canAppraise);
  const errors = validateAnswers(answers, questions);
  return (
    <div className="assessment-layout">
      <PageHeader
        eyebrow="AVALIAÇÃO ESTRUTURADA"
        title="Um olhar sobre o desenvolvimento"
        description={
          a ? `${a.crianca_nome} · ${ageLabel(a.idade_meses)}` : 'A preparar o formulário…'
        }
        action={<Badge tone="rascunho">Rascunho</Badge>}
      />
      <DataState loading={isLoading || !protocol || !ready} error={error}>
        {a && (
          <>
            <Alert tone="warning">
              Adaptação académica referenciada. A escala 0–4 é descritiva. Sem apreciação
              profissional, a análise real permanece inconclusiva.
            </Alert>
            <div className="stepper" aria-label={`Etapa ${step + 1} de 8: ${steps[step]}`}>
              {steps.map((s, i) => (
                <div key={s} className={`step ${i === step ? 'active' : i < step ? 'done' : ''}`}>
                  <div className="step-circle">
                    {i < step ? <Icon name="check" size={14} /> : String(i + 1).padStart(2, '0')}
                  </div>
                  <span className="step-label">{s}</span>
                </div>
              ))}
            </div>
            {issue && (
              <div style={{ marginBottom: 20 }}>
                <Alert tone="error">
                  {issue}{' '}
                  <Button variant="ghost" onClick={() => void save().catch(() => {})}>
                    Tentar guardar
                  </Button>
                </Alert>
              </div>
            )}
            {step === 0 && (
              <Card title="Antes de começar" description="Confirme o contexto desta avaliação.">
                <div className="stack">
                  <div className="profile-info">
                    <div className="info-item">
                      <small>Criança</small>
                      <span>{a.crianca_nome}</span>
                    </div>
                    <div className="info-item">
                      <small>Idade nesta avaliação</small>
                      <span>{ageLabel(a.idade_meses)}</span>
                    </div>
                    <div className="info-item">
                      <small>Avaliador</small>
                      <span>{a.avaliador_nome}</span>
                    </div>
                  </div>
                  <Alert>
                    Responda com base no que observou. A escala vai de 0 (nunca) a 4 (sempre). As
                    respostas são guardadas ao longo do preenchimento.
                  </Alert>
                  {!features?.realAnalysis && (
                    <Alert tone="warning">
                      Questionário académico não validado. As perguntas propostas aguardam revisão
                      clínica e académica.
                    </Alert>
                  )}
                </div>
              </Card>
            )}
            {step >= 1 && step <= 4 && (
              <Card
                title={`${domain} · ${domains[domain]}`}
                description="Considere situações observadas no quotidiano da criança."
              >
                <div className="question-list">
                  {formQuestions
                    .filter((q) => q.domain === domain)
                    .map((q) =>
                      q.type === 'frequency' ? (
                        <fieldset key={q.id} className="frequency">
                          <legend>{q.label}</legend>
                          <p className="question-hint">{q.hint}</p>
                          <div className="frequency-options">
                            {frequencies.map((f, i) => (
                              <label key={f}>
                                <input
                                  type="radio"
                                  name={q.id}
                                  value={i}
                                  checked={answers[q.id] === i}
                                  onChange={() => setAnswers((a) => ({ ...a, [q.id]: i }))}
                                />
                                <strong>{i}</strong>
                                <span>{f}</span>
                              </label>
                            ))}
                          </div>
                          <button
                            className="link-btn"
                            style={{ fontSize: 11, marginTop: 12 }}
                            onClick={() => setAnswers((a) => ({ ...a, [q.id]: null }))}
                          >
                            {answers[q.id] === null
                              ? 'Informação assinalada como desconhecida'
                              : 'Não sei informar'}
                          </button>
                        </fieldset>
                      ) : q.type === 'text' ? (
                        <TextArea
                          key={q.id}
                          label={q.label}
                          hint={q.hint}
                          maxLength={1000}
                          value={String(answers[q.id] ?? '')}
                          onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                          placeholder="Fontes, contextos, apreciação e limites da informação"
                        />
                      ) : (
                        <Combobox
                          key={q.id}
                          label={q.label}
                          hint={q.hint}
                          value={String(answers[q.id] ?? '')}
                          onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
                          options={q.options ?? []}
                          required={q.required}
                        />
                      ),
                    )}
                </div>
              </Card>
            )}
            {step === 5 && (
              <Card
                title="Contexto e observações"
                description="Complemente as respostas com exemplos relevantes."
              >
                <TextArea
                  label="Observações do cuidador ou educador"
                  placeholder="Descreva situações concretas, intervenções anteriores ou informação relevante para compreender as respostas."
                  hint="Evite nomes, contactos ou moradas de outras pessoas. Até 4 000 caracteres."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <div style={{ marginTop: 20 }}>
                  <Alert>
                    As observações são informação a analisar. Não inclua instruções para o sistema
                    nem dados desnecessários.
                  </Alert>
                </div>
              </Card>
            )}
            {step === 6 && (
              <div className="stack">
                <Card
                  title="Rever antes de analisar"
                  description="Confirme as respostas. Os campos obrigatórios em falta são indicados abaixo."
                >
                  {!canAppraise && questions.some((q) => q.professionalOnly) && (
                    <Alert>
                      Esta revisão mostra as perguntas disponíveis para o seu perfil. A apreciação
                      profissional é preenchida por um profissional activo. Sem essa apreciação, a
                      análise real permanece inconclusiva.
                    </Alert>
                  )}
                  {errors.length > 0 && (
                    <Alert tone="warning">
                      Existem {errors.length} informações obrigatórias em falta ou desconhecidas.
                      Volte à etapa correspondente para as rever.
                    </Alert>
                  )}
                  {Object.entries(domains).map(([d, title]) => (
                    <div key={d} style={{ marginTop: 22 }}>
                      <div className="card-heading" style={{ marginBottom: 8 }}>
                        <h3>
                          {d} · {title}
                        </h3>
                        <Button
                          variant="ghost"
                          onClick={() => void move(['', 'A', 'B', 'C', 'D'].indexOf(d))}
                        >
                          Rever
                        </Button>
                      </div>
                      {formQuestions
                        .filter((q) => q.domain === d)
                        .map((q) => (
                          <div className="answer-summary" key={q.id}>
                            <span>{q.label}</span>
                            <strong>{reviewAnswer(q, answers[q.id])}</strong>
                          </div>
                        ))}
                    </div>
                  ))}
                </Card>
                {!features?.realAnalysis && (
                  <Alert tone="warning">
                    Nesta demonstração, o resultado é um exemplo fixo, sem interpretação clínica das
                    respostas. Nenhum dado é enviado a fornecedores externos.
                  </Alert>
                )}
              </div>
            )}
            <div className="assessment-controls">
              <div className="save-state">
                <Icon name={displayStatus === 'Guardado' ? 'check' : 'clock'} size={15} />
                {displayStatus}
              </div>
              <div className="inline">
                <Button
                  variant="secondary"
                  loading={busy}
                  onClick={() => {
                    if (step > 0) void move(step - 1);
                    else
                      void save()
                        .then(() => navigate('/avaliacoes'))
                        .catch(() => {});
                  }}
                >
                  {step === 0 ? 'Guardar e sair' : 'Voltar'}
                </Button>
                {step < 6 ? (
                  <Button icon="right" loading={busy} onClick={() => void move(step + 1)}>
                    Continuar
                  </Button>
                ) : (
                  <Button
                    icon="activity"
                    loading={busy}
                    disabled={errors.length > 0}
                    onClick={submit}
                  >
                    {!features?.realAnalysis ? 'Gerar exemplo' : 'Analisar avaliação'}
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}
