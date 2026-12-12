import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { config, emailEnabled, realAnalysisEnabled } from './config/index';
import { requestContext, errorHandler, fail, payload } from './modules/http';
import { authenticated, authRouter, accountRouter } from './modules/auth';
import { childrenRouter, consentRouter, inviteRouter } from './modules/children';
import { assessmentRouter, resultRouter } from './modules/assessments';
import { reportRouter } from './modules/reports';
import { generalRouter, adminRouter } from './modules/general';
import { db } from './database/models';
export const app = express();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: config.production ? undefined : false }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', requestContext);
app.use('/api', (req, _res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.headers.origin;
    if (origin && origin !== config.APP_ORIGIN)
      return fail(403, 'ORIGIN', 'Origem não autorizada.');
    if (req.headers['sec-fetch-site'] === 'cross-site')
      return fail(403, 'ORIGIN', 'Origem não autorizada.');
    if (req.method !== 'DELETE' && !req.is('application/json'))
      return fail(415, 'CONTENT_TYPE', 'Envie os dados em JSON.');
  }
  next();
});
app.use(
  '/api',
  rateLimit({
    windowMs: 60000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: { code: 'RATE_LIMIT', message: 'Aguarde um momento antes de tentar novamente.' },
    },
  }),
);
app.get('/api/health', async (_req, res) => {
  await db.authenticate();
  payload(res, { status: 'ok' });
});
app.get('/api/v1/config/public', (_req, res) =>
  payload(res, {
    demo: config.demo,
    emailEnabled,
    realAnalysis: realAnalysisEnabled(),
    analysisProvider: config.AI_PROVIDER,
  }),
);
app.use(
  '/api/v1/auth',
  rateLimit({ windowMs: 60000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }),
  authRouter,
);
app.use('/api/v1', authenticated);
app.use('/api/v1/me', accountRouter);
app.use('/api/v1/criancas', childrenRouter);
app.use('/api/v1/consentimentos', consentRouter);
app.use('/api/v1/convites', inviteRouter);
app.use('/api/v1/avaliacoes', assessmentRouter);
app.use('/api/v1/resultados', resultRouter);
app.use('/api/v1/relatorios', reportRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1', generalRouter);
app.use('/api', () => fail(404, 'NOT_FOUND', 'Recurso não encontrado.'));
const web = resolve('dist/web');
if (existsSync(web)) {
  app.use(express.static(web));
  app.get('/{*path}', (_req, res) => res.sendFile(resolve(web, 'index.html')));
}
app.use(errorHandler);
