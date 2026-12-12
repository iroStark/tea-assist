import { readFileSync, writeFileSync } from 'node:fs';
const mounts = {
  authRouter: '/auth',
  accountRouter: '/me',
  childrenRouter: '/criancas',
  consentRouter: '/consentimentos',
  inviteRouter: '/convites',
  assessmentRouter: '/avaliacoes',
  resultRouter: '/resultados',
  reportRouter: '/relatorios',
  adminRouter: '/admin',
  generalRouter: '',
};
const paths = {};
function add(router, method, path) {
  const full = (mounts[router] + (path === '/' ? '' : path)).replace(/:([a-z_]+)/g, '{$1}');
  const parameters = [...full.matchAll(/\{([^}]+)\}/g)].map((m) => ({
    name: m[1],
    in: 'path',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  }));
  paths[full] ??= {};
  paths[full][method] = {
    summary: `${method.toUpperCase()} ${full}`,
    tags: [mounts[router].slice(1) || 'geral'],
    security: router === 'authRouter' ? [] : [{ bearerAuth: [] }],
    ...(parameters.length ? { parameters } : {}),
    responses: {
      200: {
        description: 'Operação concluída; envelope data salvo nas listagens paginadas e no PDF.',
      },
      400: { description: 'Dados inválidos.' },
      401: { description: 'Sessão ausente, expirada ou revogada.' },
      403: { description: 'Permissão ou origem insuficiente.' },
      404: { description: 'Recurso inexistente ou fora do âmbito autorizado.' },
      409: { description: 'Conflito de estado ou revisão.' },
      422: { description: 'Validação do domínio.' },
      429: { description: 'Limite de pedidos.' },
    },
  };
}
for (const file of ['auth', 'children', 'assessments', 'reports', 'general']) {
  const source = readFileSync(`apps/api/src/modules/${file}.ts`, 'utf8');
  for (const match of source.matchAll(/(\w+Router)\.(get|post|patch|delete)\(\s*'([^']+)'/g))
    add(match[1], match[2], match[3]);
}
add('authRouter', 'post', '/verificacao');
add('authRouter', 'post', '/redefinicao');
paths['/auth/refresh'].post.description =
  'Usa cookie HttpOnly tea_refresh; devolve novo JWT e roda o token do cookie.';
paths['/avaliacoes/{id}/analisar'].post.parameters.push({
  name: 'Idempotency-Key',
  in: 'header',
  required: true,
  schema: { type: 'string', minLength: 8, maxLength: 150 },
});
paths['/avaliacoes/{id}/analisar'].post.responses['202'] = {
  description: 'Trabalho criado ou trabalho existente da avaliação.',
};
paths['/relatorios'].post.responses['202'] = { description: 'PDF em fila.' };
paths['/criancas'].post.responses['201'] = { description: 'Criança e consentimento criados.' };
paths['/relatorios/{id}/pdf'].get.responses['200'] = {
  description: 'PDF autenticado, sem cache.',
  content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } },
};
const spec = {
  openapi: '3.0.3',
  info: {
    title: 'TEA ASSIST — inventário REST',
    version: '1.0.0',
    description:
      'Inventário gerado das rotas implementadas. Os schemas Zod em packages/contracts/src e módulos da API são os contratos normativos dos campos; este inventário não é um SDK completo. Pedidos mutáveis requerem JSON e origem autorizada. Acesso clínico depende de vínculo por criança.',
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
  },
  paths,
};
writeFileSync('docs/api/openapi.yaml', JSON.stringify(spec, null, 2) + '\n');
console.log(`${Object.keys(paths).length} caminhos REST documentados.`);
