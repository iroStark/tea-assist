import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import type { User } from '../../../../packages/contracts/src';
import { refreshSession, post, setToken, get } from '../lib/api';
import { Alert, IconButton, Loading } from '../../../../packages/ui/src';
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 15000, refetchOnWindowFocus: true } },
});
const AuthContext = createContext<{
  user: User | null;
  loading: boolean;
  login: (data: any) => void;
  logout: () => Promise<void>;
}>({ user: null, loading: true, login: () => {}, logout: async () => {} });
export const useAuth = () => useContext(AuthContext);
const ToastContext = createContext<(message: string, tone?: 'success' | 'error') => void>(() => {});
export const useToast = () => useContext(ToastContext);
export function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  useEffect(() => {
    refreshSession()
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          user,
          loading,
          login: (d) => {
            setToken(d.token);
            setUser(d.user);
            queryClient.clear();
          },
          logout: async () => {
            try {
              await post('/auth/logout', {});
            } finally {
              setToken(null);
              setUser(null);
              queryClient.clear();
            }
          },
        }}
      >
        <ToastContext.Provider value={(message, tone = 'success') => setToast({ message, tone })}>
          {children}
          {toast && (
            <div className="toast">
              <Alert tone={toast.tone}>{toast.message}</Alert>
              <IconButton icon="close" label="Fechar mensagem" onClick={() => setToast(null)} />
            </div>
          )}
        </ToastContext.Provider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}
export function useData<T = any>(path: string, enabled = true, interval?: number) {
  return useQuery({
    queryKey: [path],
    queryFn: ({ signal }) => get<T>(path, signal),
    enabled,
    refetchInterval: interval,
  });
}
export function DataState({
  loading,
  error,
  children,
}: {
  loading: boolean;
  error: Error | null;
  children: ReactNode;
}) {
  if (error) return <Alert tone="error">{error.message}</Alert>;
  if (loading) return <Loading />;
  return <>{children}</>;
}
