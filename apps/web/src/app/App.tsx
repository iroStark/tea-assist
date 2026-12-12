import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Providers } from './providers';
import { Shell } from '../layouts/Shell';
import { AuthPage } from '../features/Auth';
import { Dashboard } from '../features/Dashboard';
import { Children, ChildForm } from '../features/Children';
import { ChildDetail } from '../features/ChildDetail';
import { Assessments, NewAssessment } from '../features/Assessments';
import { AssessmentForm } from '../features/AssessmentForm';
import { Result } from '../features/Result';
import { Reports } from '../features/Reports';
import { More, Account, Help, Invite } from '../features/Account';
import { Admin } from '../features/Admin';
import { Design } from '../features/Design';
import './app.css';
export function App() {
  return (
    <Providers>
      <BrowserRouter>
        <Routes>
          {[
            'entrar',
            'registar',
            'recuperar-acesso',
            'redefinir-palavra-passe',
            'verificar-email',
          ].map((p) => (
            <Route key={p} path={`/${p}`} element={<AuthPage />} />
          ))}
          {import.meta.env.DEV && <Route path="/design" element={<Design />} />}
          <Route element={<Shell />}>
            <Route index element={<Navigate to="/inicio" replace />} />
            <Route path="/inicio" element={<Dashboard />} />
            <Route path="/criancas" element={<Children />} />
            <Route path="/criancas/nova" element={<ChildForm />} />
            <Route path="/criancas/:id" element={<ChildDetail />} />
            <Route path="/criancas/:id/editar" element={<ChildForm />} />
            <Route path="/avaliacoes" element={<Assessments />} />
            <Route path="/avaliacoes/nova" element={<NewAssessment />} />
            <Route path="/avaliacoes/:id/preencher" element={<AssessmentForm />} />
            <Route path="/avaliacoes/:id/resultado" element={<Result />} />
            <Route path="/revisoes" element={<Assessments reviews />} />
            <Route path="/relatorios" element={<Reports />} />
            <Route path="/mais" element={<More />} />
            <Route path="/conta" element={<Account />} />
            <Route path="/ajuda" element={<Help />} />
            <Route path="/convite" element={<Invite />} />
            <Route path="/administracao" element={<Admin />} />
            <Route path="*" element={<Navigate to="/inicio" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </Providers>
  );
}
