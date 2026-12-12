import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Combobox, Field, PasswordField, Icon } from '../../../../packages/ui/src';
import { Brand } from '../layouts/Shell';
import { post } from '../lib/api';
import { useAuth, useData } from '../app/providers';
export function AuthPage() {
  const location = useLocation(),
    navigate = useNavigate();
  const { user, login } = useAuth();
  const { data: config } = useData<{ demo: boolean; emailEnabled: boolean }>('/config/public');
  const [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [role, setRole] = useState('cuidador');
  const [demoRole, setDemoRole] = useState('profissional');
  const mode = location.pathname;
  const register = mode === '/registar',
    recover = mode === '/recuperar-acesso',
    reset = mode === '/redefinir-palavra-passe',
    verify = mode === '/verificar-email';
  if (user && !reset && !verify) return <Navigate to="/inicio" replace />;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (recover) {
        const r = await post('/auth/recuperacao', { email: data.email });
        setMessage(r.message);
      } else if (reset) {
        await post('/auth/redefinicao', { token: location.hash.slice(1), password: data.password });
        setMessage('Palavra-passe actualizada. Pode entrar na sua conta.');
      } else if (verify) {
        await post('/auth/verificacao', { token: location.hash.slice(1) });
        setMessage('Email verificado. Pode continuar.');
      } else {
        if (register && data.password !== data.confirmation)
          throw new Error('As palavras-passe não coincidem.');
        const r = await post(
          register ? '/auth/registo' : '/auth/login',
          register
            ? {
                nome: data.nome,
                email: data.email,
                password: data.password,
                perfil: role,
                termos: data.termos === 'on',
              }
            : { email: data.email, password: data.password },
        );
        login(r);
        navigate('/inicio');
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (config && !config.emailEnabled && (register || recover || reset || verify))
    return (
      <div className="auth-page">
        <section className="auth-form">
          <div className="auth-form-inner">
            <h1>Função temporariamente desactivada</h1>
            <p>
              O registo público, a recuperação e a verificação por email estão suspensos. As contas
              existentes continuam disponíveis.
            </p>
            <Link to="/entrar">Voltar à entrada</Link>
          </div>
        </section>
      </div>
    );
  return (
    <div className="auth-page">
      <section className="auth-story">
        <Brand />
        <div>
          <div className="eyebrow">UM OLHAR ATENTO AO DESENVOLVIMENTO</div>
          <h1>
            Compreender melhor.
            <br />
            <em>Acompanhar de perto.</em>
          </h1>
          <p>
            Um espaço para reunir observações, apoiar decisões e acompanhar o desenvolvimento de
            cada criança.
          </p>
          <div className="auth-art" aria-hidden="true">
            <div className="inline" style={{ marginBottom: 20, color: 'var(--brand)' }}>
              <Icon name="child" size={28} />
              <strong>Cada percurso importa</strong>
            </div>
            <div className="mini-line" />
            <div className="mini-line" />
            <div className="art-chart">
              {[40, 52, 48, 65, 75, 88].map((h, i) => (
                <i key={i} style={{ height: h }} />
              ))}
            </div>
          </div>
        </div>
        <small>TEA ASSIST · Projecto académico de Dina Lidoki · Lubango</small>
      </section>
      <section className="auth-form">
        <div className="auth-form-inner">
          <div className="eyebrow">BEM-VINDO AO TEA ASSIST</div>
          <h2>
            {register
              ? 'Crie a sua conta'
              : recover
                ? 'Recuperar acesso'
                : reset
                  ? 'Nova palavra-passe'
                  : verify
                    ? 'Verificar email'
                    : 'Um cuidado mais próximo.'}
          </h2>
          <p className="intro">
            {register
              ? 'Comece a organizar o acompanhamento.'
              : recover
                ? 'Receba uma ligação para recuperar a conta.'
                : reset
                  ? 'Escolha uma palavra-passe segura.'
                  : verify
                    ? 'Confirme a verificação da sua conta.'
                    : 'Entre no seu espaço de acompanhamento.'}
          </p>
          {error && <Alert tone="error">{error}</Alert>}
          {message ? (
            <div className="stack">
              <Alert tone="success">{message}</Alert>
              <Link to="/entrar">Voltar à entrada</Link>
            </div>
          ) : (
            <form onSubmit={submit}>
              {register && (
                <Field
                  label="Nome completo"
                  name="nome"
                  icon="user"
                  placeholder="Como se chama?"
                  required
                />
              )}
              {!reset && !verify && (
                <Field
                  label="Email"
                  type="email"
                  name="email"
                  icon="mail"
                  placeholder="nome@exemplo.com"
                  autoComplete="email"
                  required
                />
              )}
              {!recover && !verify && (
                <PasswordField
                  name="password"
                  autoComplete={register || reset ? 'new-password' : 'current-password'}
                  required
                  minLength={register || reset ? 12 : undefined}
                />
              )}{' '}
              {register && (
                <>
                  <PasswordField
                    label="Confirmar palavra-passe"
                    name="confirmation"
                    autoComplete="new-password"
                    required
                  />
                  <Combobox
                    label="Perfil"
                    value={role}
                    onChange={setRole}
                    options={[
                      { value: 'cuidador', label: 'Cuidador' },
                      { value: 'educador', label: 'Educador' },
                      { value: 'profissional', label: 'Profissional de saúde' },
                    ]}
                    hint="Os perfis profissionais requerem verificação."
                  />
                  <label className="checkbox-label">
                    <input type="checkbox" name="termos" required />
                    <span>
                      Compreendo a finalidade de apoio do sistema e aceito a criação da conta. O
                      consentimento de cada criança será registado separadamente.
                    </span>
                  </label>
                </>
              )}
              <Button type="submit" loading={busy} icon="right" className="full-width">
                {register
                  ? 'Criar conta'
                  : recover
                    ? 'Enviar instruções'
                    : reset
                      ? 'Guardar palavra-passe'
                      : verify
                        ? 'Verificar email'
                        : 'Entrar na minha conta'}
              </Button>
            </form>
          )}
          {config?.emailEnabled && (
            <div className="auth-links">
              <Link to={register ? '/entrar' : '/registar'}>
                {register ? 'Já tenho uma conta' : 'Criar uma conta'}
              </Link>
              {!recover && <Link to="/recuperar-acesso">Recuperar acesso</Link>}
            </div>
          )}
          {!config?.emailEnabled && (
            <p className="auth-note">
              Recuperação e registo por email temporariamente desactivados.
            </p>
          )}
          {config?.demo && !recover && !register && !reset && !verify && (
            <div className="auth-demo">
              <p>Explore o sistema com contas e dados fictícios.</p>
              <div className="stack">
                <Combobox
                  label="Explorar como"
                  value={demoRole}
                  onChange={setDemoRole}
                  options={[
                    { value: 'profissional', label: 'Profissional de saúde' },
                    { value: 'cuidador', label: 'Cuidador' },
                    { value: 'administrador', label: 'Administrador' },
                  ]}
                />
                <Button
                  variant="secondary"
                  icon="activity"
                  loading={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      login(await post('/auth/demo', { perfil: demoRole }));
                      navigate('/inicio');
                    } catch (e: any) {
                      setError(e.message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Entrar na demonstração
                </Button>
              </div>
            </div>
          )}
          <p className="auth-note">
            Ferramenta de apoio. A avaliação presencial por profissionais especializados é
            indispensável.
          </p>
        </div>
      </section>
    </div>
  );
}
