export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public fields?: Record<string, string[]>,
  ) {
    super(message);
  }
}
let token: string | null = null;
let refreshing: Promise<any> | null = null;
export function setToken(value: string | null) {
  token = value;
}
export async function refreshSession() {
  if (!refreshing)
    refreshing = fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    })
      .then(async (r) => {
        if (!r.ok) throw new ApiError('A sessão terminou.', 401, 'SESSION');
        const j = await r.json();
        token = j.data.token;
        return j.data;
      })
      .finally(() => {
        refreshing = null;
      });
  return refreshing;
}
export async function request<T = any>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
    signal?: AbortSignal;
    blob?: boolean;
    retry?: boolean;
  } = {},
): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    method: options.method ?? 'GET',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });
  if (response.status === 401 && options.retry !== false && !path.startsWith('/auth')) {
    await refreshSession();
    return request<T>(path, { ...options, retry: false });
  }
  if (!response.ok) {
    let error;
    try {
      error = (await response.json()).error;
    } catch {
      error = { message: 'Não foi possível completar o pedido.' };
    }
    throw new ApiError(
      error?.message ?? 'Pedido não concluído.',
      response.status,
      error?.code ?? 'ERROR',
      error?.fieldErrors,
    );
  }
  return (options.blob ? await response.blob() : await response.json()) as T;
}
export const get = async <T = any>(path: string, signal?: AbortSignal) =>
  (await request<{ data: T }>(path, { signal })).data;
export const post = async <T = any>(path: string, body: unknown) =>
  (await request<{ data: T }>(path, { method: 'POST', body })).data;
export const patch = async <T = any>(path: string, body: unknown) =>
  (await request<{ data: T }>(path, { method: 'PATCH', body })).data;
export const date = (value: string) =>
  new Date(value).toLocaleDateString('pt-AO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Luanda',
  });
export async function downloadPDF(id: string) {
  const blob = await request<Blob>(`/relatorios/${id}/pdf`, { blob: true });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `TEA-ASSIST-${id.slice(0, 8)}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
