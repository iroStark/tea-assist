import { NavLink, Outlet, useLocation, Navigate, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Icon, Avatar, Alert, Loading, type IconName } from '../../../../packages/ui/src';
import { useAuth, useData } from '../app/providers';
import { roleLabels } from '../../../../packages/contracts/src';
const nav: { to: string; label: string; icon: IconName }[] = [
  { to: '/inicio', label: 'Visão geral', icon: 'home' },
  { to: '/criancas', label: 'Crianças', icon: 'child' },
  { to: '/avaliacoes', label: 'Avaliações', icon: 'activity' },
  { to: '/relatorios', label: 'Relatórios', icon: 'file' },
];
export function Brand() {
  return (
    <Link to="/inicio" className="brand">
      <span className="brand-mark">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span>
        TEA <strong>ASSIST</strong>
        <small>Cuidar. Compreender. Acompanhar.</small>
      </span>
    </Link>
  );
}
export function Shell() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const [online, setOnline] = useState(navigator.onLine);
  const { data: config } = useData<{ demo: boolean; realAnalysis: boolean }>('/config/public');
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    window.addEventListener('online', on);
    window.addEventListener('offline', on);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', on);
    };
  }, []);
  if (loading)
    return (
      <main className="auth-loading">
        <Loading />
      </main>
    );
  if (!user) return <Navigate to="/entrar" replace />;
  const assessing = /\/avaliacoes\/[^/]+\/preencher/.test(location.pathname);
  return (
    <div className={`app-shell ${assessing ? 'assessing' : ''}`}>
      <a className="skip-link" href="#main">
        Saltar para o conteúdo
      </a>
      <aside className="sidebar">
        <Brand />
        <div className="nav-label">ESPAÇO DE ACOMPANHAMENTO</div>
        <nav aria-label="Navegação principal">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
              {n.to === '/avaliacoes' && <span className="nav-plus">+</span>}
            </NavLink>
          ))}
          {user.perfil === 'profissional' && (
            <NavLink to="/revisoes">
              <Icon name="check" />
              Revisão profissional
            </NavLink>
          )}
          {user.perfil === 'administrador' && (
            <NavLink to="/administracao">
              <Icon name="settings" />
              Administração
            </NavLink>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card">
            <span className="support-icon">
              <Icon name="heart" />
            </span>
            <strong>Cada criança, um caminho.</strong>
            <p>Informação organizada para um acompanhamento mais próximo.</p>
            <Link to="/ajuda">
              Conhecer o TEA ASSIST <Icon name="right" size={16} />
            </Link>
          </div>
          <NavLink to="/ajuda" className="sidebar-help">
            <Icon name="info" />
            Ajuda e orientações
          </NavLink>
          <button className="sidebar-user" onClick={() => void logout()} title="Terminar sessão">
            <Avatar name={user.nome} />
            <span>
              <strong>{user.nome}</strong>
              <small>{roleLabels[user.perfil]}</small>
            </span>
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>
      <div className="app-body">
        <header className="topbar">
          <div className="breadcrumb">
            <Icon name="home" size={17} />
            <span>/</span>
            <span>
              {nav.find((n) => location.pathname.startsWith(n.to))?.label ?? 'O meu espaço'}
            </span>
          </div>
          <div className="topbar-right">
            {config?.demo && (
              <span className="demo-pill">
                {config.realAnalysis ? 'Investigação · IA activa' : 'Ambiente de demonstração'}
              </span>
            )}
            <span className="today">
              {new Date().toLocaleDateString('pt-AO', {
                day: 'numeric',
                month: 'long',
                timeZone: 'Africa/Luanda',
              })}
            </span>
            <Link to="/conta" aria-label="A minha conta">
              <Avatar name={user.nome} small />
            </Link>
          </div>
        </header>
        <main id="main" className="main-content">
          {!online && (
            <div className="network-banner">
              <Alert tone="warning">
                Sem ligação. As alterações por guardar ficam nesta janela até a ligação regressar.
              </Alert>
            </div>
          )}
          {user.estado === 'pendente' && (
            <Alert tone="warning">A conta aguarda verificação do perfil pela administração.</Alert>
          )}
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>TEA ASSIST · Apoio ao diagnóstico e prognóstico</span>
          <span>Um olhar atento ao desenvolvimento.</span>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Navegação móvel">
        {[...nav.slice(0, 3), { to: '/mais', label: 'Mais', icon: 'more' as IconName }].map((n) => (
          <NavLink key={n.to} to={n.to}>
            <Icon name={n.icon} size={23} />
            <span>{n.to === '/inicio' ? 'Início' : n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
