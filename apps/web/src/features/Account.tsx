import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Alert,
  Button,
  Card,
  Combobox,
  DataTable,
  Field,
  Icon,
  PageHeader,
  PasswordField,
  TextArea,
  type IconName,
} from '../../../../packages/ui/src';
import { useAuth, useData, useToast, queryClient } from '../app/providers';
import { post, patch, request, date } from '../lib/api';
import { roleLabels } from '../../../../packages/contracts/src';
export function More() {
  const { user, logout } = useAuth();
  const links: { to: string; label: string; icon: IconName }[] = [
    { to: '/relatorios', label: 'Relatórios', icon: 'file' },
    { to: '/conta', label: 'A minha conta', icon: 'user' },
    { to: '/ajuda', label: 'Ajuda e orientações', icon: 'info' },
  ];
  if (user?.perfil === 'profissional')
    links.push({ to: '/revisoes', label: 'Revisão profissional', icon: 'check' });
  if (user?.perfil === 'administrador')
    links.push({ to: '/administracao', label: 'Administração', icon: 'settings' });
  return (
    <>
      <PageHeader
        title="O meu espaço"
        description="Conta, relatórios e orientações num só lugar."
      />
      <div className="more-grid">
        {links.map((l) => (
          <Link to={l.to} key={l.to} className="more-link">
            <Icon name={l.icon} />
            <strong>{l.label}</strong>
            <Icon name="right" />
          </Link>
        ))}
        <Button variant="secondary" icon="logout" onClick={() => void logout()}>
          Terminar sessão
        </Button>
      </div>
    </>
  );
}
export function Account() {
  const { user, logout } = useAuth(),
    toast = useToast();
  const [busy, setBusy] = useState(false),
    [requestType, setRequestType] = useState('acesso');
  const { data: sessions } = useData<any[]>('/me/sessoes');
  const { data: requests } = useData<any[]>('/pedidos-dados');
  async function handle(e: FormEvent<HTMLFormElement>, kind: string) {
    e.preventDefault();
    setBusy(true);
    const form = e.currentTarget,
      values = Object.fromEntries(new FormData(form));
    try {
      if (kind === 'password') {
        await post('/me/palavra-passe', { actual: values.actual, nova: values.nova });
        await logout();
        return;
      }
      if (kind === 'request')
        await post('/pedidos-dados', { tipo: requestType, mensagem: values.mensagem });
      await queryClient.invalidateQueries();
      toast('Pedido registado.');
      form.reset();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="CONTA"
        title="A minha conta"
        description="Gerir o acesso e os seus pedidos sobre os dados."
      />
      <div className="split-grid">
        <div className="stack">
          <Card title="Identificação">
            <div className="profile-info">
              <div className="info-item">
                <small>Nome</small>
                <span>{user?.nome}</span>
              </div>
              <div className="info-item">
                <small>Perfil</small>
                <span>{roleLabels[user?.perfil ?? '']}</span>
              </div>
              <div className="info-item">
                <small>Email</small>
                <span style={{ overflowWrap: 'anywhere' }}>{user?.email}</span>
              </div>
            </div>
          </Card>
          <Card title="Alterar palavra-passe">
            <form onSubmit={(e) => void handle(e, 'password')} className="stack">
              <PasswordField label="Palavra-passe actual" name="actual" required />
              <PasswordField
                label="Nova palavra-passe"
                name="nova"
                required
                minLength={12}
                autoComplete="new-password"
              />
              <Button type="submit" loading={busy} icon="lock">
                Alterar e terminar sessões
              </Button>
            </form>
          </Card>
          <Card title="Sessões activas">
            {sessions?.map((s) => (
              <div className="review-item" key={s.id}>
                <div className="inline" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <strong className="text-sm">Sessão de {date(s.criado_em)}</strong>
                    <p className="text-sm">Expira em {date(s.expira_em)}</p>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      try {
                        await request(`/me/sessoes/${s.id}`, { method: 'DELETE' });
                        await queryClient.invalidateQueries();
                        toast('Sessão terminada.');
                      } catch (e: any) {
                        toast(e.message, 'error');
                      }
                    }}
                  >
                    Terminar
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        </div>
        <div className="stack">
          <Card title="Pedidos sobre os dados">
            <form onSubmit={(e) => void handle(e, 'request')} className="stack">
              <Combobox
                label="Tipo de pedido"
                value={requestType}
                onChange={setRequestType}
                options={[
                  { value: 'acesso', label: 'Acesso aos dados' },
                  { value: 'rectificacao', label: 'Rectificação' },
                  { value: 'oposicao', label: 'Oposição' },
                  { value: 'eliminacao', label: 'Eliminação' },
                ]}
              />
              <TextArea
                name="mensagem"
                label="Descrição do pedido"
                placeholder="Indique o âmbito e o que pretende solicitar"
                minLength={5}
                required
              />
              <Button type="submit" loading={busy}>
                Registar pedido
              </Button>
            </form>
          </Card>
          <Card title="Os meus pedidos">
            {requests?.length ? (
              requests.map((r) => (
                <div key={r.id} className="review-item">
                  <strong className="text-sm">
                    {r.tipo} · {r.estado}
                  </strong>
                  <p>{r.resposta || 'A aguardar tratamento.'}</p>
                  <small>{date(r.criado_em)}</small>
                </div>
              ))
            ) : (
              <p className="text-sm">Ainda não existem pedidos.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
export function Help() {
  const toast = useToast();
  const [category, setCategory] = useState('sugestao'),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const form = e.currentTarget;
    try {
      await post('/feedback', {
        categoria: category,
        mensagem: new FormData(form).get('mensagem'),
      });
      toast('A sua mensagem foi registada.');
      form.reset();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="ORIENTAÇÕES"
        title="Estamos aqui para ajudar"
        description="Compreenda o fluxo e encontre respostas para começar."
      />
      <div className="split-grid">
        <div className="stack">
          <Card title="Como acompanhar uma criança">
            <ol className="recommendations">
              <li>Registe a criança e o consentimento do representante legal.</li>
              <li>Preencha uma avaliação com base em observações reais.</li>
              <li>Reveja os quatro domínios e o contexto antes de submeter.</li>
              <li>Consulte a justificação, prognóstico e recomendações.</li>
              <li>Solicite revisão profissional e acompanhe o histórico.</li>
            </ol>
          </Card>
          <Card title="Como responder à escala">
            <p className="text-sm">
              0 — Nunca · 1 — Raramente · 2 — Às vezes · 3 — Frequentemente · 4 — Sempre.
            </p>
            <p className="text-sm" style={{ marginTop: 15 }}>
              Se não souber responder, assinale que não sabe informar. Ausência de informação não
              significa “nunca”.
            </p>
          </Card>
          <Alert>
            O TEA ASSIST é uma ferramenta de apoio. A classificação estimada não substitui avaliação
            presencial por profissionais especializados.
          </Alert>
        </div>
        <Card
          title="Sugestões e apoio"
          description="Evite incluir nomes ou dados clínicos nesta mensagem."
        >
          <form onSubmit={submit} className="stack">
            <Combobox
              label="Assunto"
              value={category}
              onChange={setCategory}
              options={[
                { value: 'sugestao', label: 'Sugestão' },
                { value: 'erro', label: 'Problema no sistema' },
                { value: 'privacidade', label: 'Privacidade e acesso' },
              ]}
            />
            <TextArea
              label="Mensagem"
              name="mensagem"
              placeholder="Descreva como podemos melhorar ou ajudar"
              required
              minLength={5}
            />
            <Button type="submit" loading={busy} icon="mail">
              Registar mensagem
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
export function Invite() {
  const { data: features } = useData<{ emailEnabled: boolean }>('/config/public');
  const location = useLocation(),
    toast = useToast();
  const [done, setDone] = useState(false);
  return (
    <div className="form-page">
      <PageHeader
        title="Convite de acompanhamento"
        description="Aceite o acesso a uma criança usando a conta destinatária."
      />
      <Card>
        {!features?.emailEnabled ? (
          <Alert>Convites por email temporariamente desactivados.</Alert>
        ) : done ? (
          <Alert tone="success">
            Convite aceite. O perfil está disponível na lista de crianças.
          </Alert>
        ) : (
          <div className="stack">
            <Alert>
              O convite associa a sua conta à criança com as permissões concedidas pelo responsável.
            </Alert>
            <Button
              onClick={async () => {
                try {
                  await post('/convites/aceitar', { token: location.hash.slice(1) });
                  await queryClient.invalidateQueries();
                  setDone(true);
                } catch (e: any) {
                  toast(e.message, 'error');
                }
              }}
            >
              Aceitar convite
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
